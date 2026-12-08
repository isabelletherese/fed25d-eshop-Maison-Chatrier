import { z } from "zod";
import { sql } from "@/lib/db";
import { hasValidStripeSignature } from "@/lib/integrations/payment";
import { uuidPattern } from "@/lib/order-details";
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
      const [pending] = await transaction`
        select id from orders
        where id = ${orderId} and payment_status = 'pending'
          and (stripe_checkout_session_id is null or stripe_checkout_session_id = ${sessionId})
        for update
      `;
      if (!pending) return null;

      const sizes = await deductReservedStock(transaction, orderId);
      await transaction`
        update orders set payment_status = 'paid', stripe_checkout_session_id = ${sessionId}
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

function errorType(error: unknown) {
  return error instanceof Error ? error.name : "UnknownError";
}
