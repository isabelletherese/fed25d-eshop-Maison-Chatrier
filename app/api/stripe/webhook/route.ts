import { z } from "zod";
import type { TransactionSql } from "postgres";
import { sql } from "@/lib/db";
import { hasValidStripeSignature } from "@/lib/integrations/payment";
import { deliveryCountryCode, uuidPattern } from "@/lib/order-details";
import { sendPaidOrderConfirmation } from "@/lib/order-email";
import { deductReservedStock } from "@/lib/product-stock";
import { syncPaidStock } from "@/lib/integrations/search";

const eventType = z.object({ type: z.string() });
const sessionFields = {
  id: z.string().startsWith("cs_test_"),
  metadata: z.object({ order_id: z.string().regex(uuidPattern) }),
};
const paymentEvent = z.object({
  data: z.object({
    object: z.object({
      ...sessionFields,
      payment_status: z.enum(["paid", "unpaid", "no_payment_required"]),
    }),
  }),
});
const expiredEvent = z.object({
  data: z.object({
    object: z.object({
      ...sessionFields,
      status: z.literal("expired"),
    }),
  }),
});

type PendingOrder = {
  user_id: string | null;
  preferred_address_save_status: string | null;
  full_name: string;
  street_address: string;
  postcode: string;
  city: string;
  phone_number: string | null;
};

export async function POST(request: Request) {
  const body = await request.text();
  if (!hasValidStripeSignature(body, request.headers.get("Stripe-Signature"))) {
    return Response.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid Stripe event." }, { status: 400 });
  }

  const event = eventType.safeParse(payload);
  if (!event.success) return Response.json({ error: "Invalid Stripe event." }, { status: 400 });
  if (event.data.type === "checkout.session.completed" || event.data.type === "checkout.session.async_payment_succeeded") {
    const payment = paymentEvent.safeParse(payload);
    if (!payment.success) return Response.json({ error: "Invalid Stripe payment event." }, { status: 400 });
    const session = payment.data.data.object;
    if (session.payment_status === "paid") return commitPayment(session.metadata.order_id, session.id);
  }
  if (event.data.type !== "checkout.session.expired") return Response.json({ received: true });

  const expiry = expiredEvent.safeParse(payload);
  if (!expiry.success) return Response.json({ error: "Invalid Stripe expiry event." }, { status: 400 });

  const session = expiry.data.data.object;
  try {
    // Stripe metadata identifies the order even when session creation timed out locally.
    await sql`
      update orders
      set payment_status = 'cancelled', stripe_checkout_session_id = ${session.id}
      where id = ${session.metadata.order_id} and payment_status = 'pending'
        and (stripe_checkout_session_id is null or stripe_checkout_session_id = ${session.id})
    `;
  } catch (error) {
    console.error("Could not cancel expired order", session.metadata.order_id, error);
    return Response.json({ error: "Could not cancel expired order." }, { status: 500 });
  }
  return Response.json({ received: true });
}

async function commitPayment(orderId: string, sessionId: string) {
  let affected;
  try {
    affected = await sql.begin(async (transaction) => {
      const [pending] = await transaction<PendingOrder[]>`
        select user_id, preferred_address_save_status, full_name, street_address, postcode, city, phone_number
        from orders
        where id = ${orderId} and payment_status = 'pending'
          and (stripe_checkout_session_id is null or stripe_checkout_session_id = ${sessionId})
        for update
      `;
      if (!pending) return null;

      const sizes = await deductReservedStock(transaction, orderId);
      let addressSaveStatus = pending.preferred_address_save_status;
      if (addressSaveStatus === "pending" && pending.user_id) {
        const shopperId = pending.user_id;
        try {
          await transaction.savepoint((addressTransaction) => savePreferredAddress(addressTransaction, shopperId, pending));
          addressSaveStatus = "saved";
        } catch (error) {
          console.error("Could not save preferred address", { orderId, errorType: errorType(error) });
          addressSaveStatus = "failed";
        }
      }
      await transaction`
        update orders set payment_status = 'paid', stripe_checkout_session_id = ${sessionId},
          preferred_address_save_status = ${addressSaveStatus}
        where id = ${orderId}
      `;
      return sizes;
    });
  } catch (error) {
    console.error("Could not commit Stripe payment", { orderId, errorType: errorType(error) });
    return Response.json({ error: "Could not commit Stripe payment." }, { status: 500 });
  }
  if (!affected) return Response.json({ received: true });

  try {
    const outcome = await sendPaidOrderConfirmation(orderId);
    if (outcome !== "accepted") console.error("Order confirmation email", { orderId, outcome });
  } catch (error) {
    console.error("Order confirmation email failed", { orderId, errorType: errorType(error) });
  }
  try {
    await syncPaidStock(orderId, affected);
  } catch (error) {
    console.error("Paid stock sync failed", {
      orderId,
      productIds: affected.map(({ productId }) => productId),
      errorType: errorType(error),
    });
  }
  return Response.json({ received: true });
}

async function savePreferredAddress(transaction: TransactionSql, shopperId: string, order: PendingOrder) {
  // Use the same shopper lock as Address book preference changes.
  await transaction`select pg_advisory_xact_lock(hashtext(${shopperId}))`;
  const postcode = order.postcode.replace(" ", "");
  const [matching] = await transaction<{ id: string }[]>`
    select id from shipping_addresses
    where user_id = ${shopperId} and country_code = ${deliveryCountryCode}
      and full_name = ${order.full_name} and street_address = ${order.street_address}
      and postcode = ${postcode} and city = ${order.city}
      and phone_number is not distinct from ${order.phone_number}
    order by is_preferred desc, created_at desc, id
    limit 1
    for update
  `;

  await transaction`
    update shipping_addresses set is_preferred = false
    where user_id = ${shopperId} and is_preferred
  `;
  if (matching) {
    await transaction`update shipping_addresses set is_preferred = true where id = ${matching.id}`;
  } else {
    await transaction`
      insert into shipping_addresses (user_id, full_name, street_address, postcode, city, phone_number, country_code, is_preferred)
      values (${shopperId}, ${order.full_name}, ${order.street_address}, ${postcode}, ${order.city}, ${order.phone_number}, ${deliveryCountryCode}, true)
    `;
  }
}

function errorType(error: unknown) {
  return error instanceof Error ? error.name : "UnknownError";
}
