import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { ISql } from "postgres";
import { sql } from "@/lib/db";
import { guestOrderCookieName, hashGuestOrderToken, makeGuestOrderToken } from "@/lib/guest-order";
import { createPaymentSession, type PaymentItem } from "@/lib/integrations/payment";
import { checkoutEmailPattern, deliveryCountryCode, deliveryFields, giftNoteLimit, uuidPattern } from "@/lib/order-details";
import { reserveStock } from "@/lib/product-stock";
import { demoDiscountOre, demoPromoCode, isDemoPromoCode } from "@/lib/promo";
import { getSignedInShopper } from "@/lib/supabase/session";

const required = z.string().trim().min(1);
const checkoutDetails = z.object({
  firstName: required,
  lastName: required,
  streetAddress: required,
  city: required,
  postcode: required.regex(/^[0-9]{3} ?[0-9]{2}$/),
  phoneNumber: z.string().trim().optional(),
  savePreferredAddress: z.boolean().optional(),
  isGift: z.boolean().optional(),
  giftNote: z.string().trim().optional(),
  promoCode: z.string().trim().nullish(),
  items: z.array(z.object({
    productSizeId: z.string().regex(uuidPattern).toLowerCase(),
    quantity: z.int().positive(),
  })).min(1),
});
const guestEmail = z.string().trim().regex(checkoutEmailPattern);

export async function POST(request: Request) {
  const shopper = await getSignedInShopper();
  const body = await request.json().catch(() => null);
  if (typeof body?.retryOrderId === "string" && uuidPattern.test(body.retryOrderId)) {
    const orderId = body.retryOrderId.toLowerCase();
    const guestToken = (await cookies()).get(guestOrderCookieName(orderId))?.value;
    const [order] = await sql<{ contact_email: string; discount_ore: number }[]>`
      select contact_email, discount_ore from orders
      where id = ${orderId} and payment_status = 'pending'
        and placed_at > now() - interval '24 hours'
        and (user_id = ${shopper?.id ?? null}
          or (user_id is null and guest_token_hash = ${hashGuestOrderToken(guestToken)}))
    `;
    if (!order) return Response.json({ error: "This payment is no longer available. Return to your bag to start again." }, { status: 409 });

    const items = await readPaymentItems(sql, orderId);
    return openPayment(request, { orderId, contactEmail: order.contact_email, items, discountOre: order.discount_ore }, false);
  }
  if (body?.countryCode !== undefined && body.countryCode !== deliveryCountryCode) {
    return Response.json({ error: "We only deliver within Sweden." }, { status: 400 });
  }
  const parsed = checkoutDetails.safeParse(body);
  const email = guestEmail.safeParse(body?.contactEmail);
  const contactEmail = shopper?.email ?? (email.success ? email.data : null);

  const fields: string[] = contactEmail ? [] : ["contactEmail"];
  if (!parsed.success) {
    for (const { name } of deliveryFields) {
      if (!body || parsed.error.issues.some(({ path }) => path[0] === name)) fields.push(name);
    }
  }
  if (fields.length > 0) return Response.json({ fields }, { status: 400 });
  if (!parsed.success || !contactEmail) return Response.json({ error: "Check your checkout details and bag." }, { status: 400 });

  const details = parsed.data;
  const isGift = details.isGift ?? false;
  const giftNote = isGift ? details.giftNote : undefined;
  if (giftNote && giftNote.length > giftNoteLimit) return Response.json({ error: "The gift note is too long." }, { status: 400 });

  if (details.promoCode && !isDemoPromoCode(details.promoCode)) {
    return Response.json({ error: "That promotional code is invalid." }, { status: 400 });
  }
  const promoCode = isDemoPromoCode(details.promoCode ?? null) ? demoPromoCode : null;
  const fullName = `${details.firstName} ${details.lastName}`;
  const guestToken = shopper ? undefined : makeGuestOrderToken();
  const preferredAddressSaveStatus = shopper && details.savePreferredAddress ? "pending" : null;

  const quantities = new Map<string, number>();
  for (const { productSizeId, quantity } of details.items) {
    quantities.set(productSizeId, (quantities.get(productSizeId) ?? 0) + quantity);
  }

  const result = await sql.begin(async (transaction) => {
    const [order] = await transaction<{ id: string }[]>`
      insert into orders (user_id, full_name, street_address, postcode, city, phone_number, promo_code,
        contact_email, guest_token_hash, is_gift, gift_note, payment_status, preferred_address_save_status)
      values (${shopper?.id ?? null}, ${fullName}, ${details.streetAddress},
        ${details.postcode}, ${details.city}, ${details.phoneNumber || null}, ${promoCode},
        ${contactEmail}, ${hashGuestOrderToken(guestToken)}, ${isGift}, ${giftNote || null}, 'pending', ${preferredAddressSaveStatus})
      returning id
    `;
    const reservation = await reserveStock(transaction, order.id, quantities);
    if (reservation.status !== "reserved") {
      await transaction`delete from orders where id = ${order.id}`;
      return reservation;
    }

    const items = await readPaymentItems(transaction, order.id);
    const subtotal = items.reduce((total, item) => total + item.unit_price_ore * item.quantity, 0);
    const discountOre = promoCode ? demoDiscountOre(subtotal) : 0;
    if (discountOre) {
      await transaction`update orders set discount_ore = ${discountOre} where id = ${order.id}`;
    }
    return { status: "reserved" as const, orderId: order.id, items, discountOre };
  });

  if (result.status === "missing") {
    return Response.json({ error: "An item in your bag is no longer available." }, { status: 409 });
  }
  if (result.status === "shortage") {
    const { name, size } = result.size;
    return Response.json({
      error: `There is not enough stock for ${name}, size ${size}.`,
      productName: name,
      size,
    }, { status: 409 });
  }

  return openPayment(request, { ...result, contactEmail }, true, guestToken);
}

function readPaymentItems(query: ISql, orderId: string) {
  return query<PaymentItem[]>`
    select product_name, size, unit_price_ore, quantity
    from order_items where order_id = ${orderId} order by product_size_id
  `;
}

async function openPayment(
  request: Request,
  order: { orderId: string; contactEmail: string; items: PaymentItem[]; discountOre: number },
  firstAttempt: boolean,
  guestToken?: string,
) {
  const confirmationUrl = `/orders/${order.orderId}`;
  const returnUrl = new URL(confirmationUrl, request.url);
  // Next can normalize the local hostname to localhost. Keep the checkout browser's origin.
  const host = request.headers.get("host");
  if (process.env.NODE_ENV === "development" && host === `127.0.0.1:${returnUrl.port}`) {
    returnUrl.hostname = "127.0.0.1";
  }
  const result = await createPaymentSession({
    id: order.orderId,
    contactEmail: order.contactEmail,
    returnUrl: returnUrl.href,
    items: order.items,
    discountOre: order.discountOre,
  });

  if (result.status === "rejected" && firstAttempt) {
    await sql`
      update orders set payment_status = 'cancelled'
      where id = ${order.orderId} and payment_status = 'pending' and stripe_checkout_session_id is null
    `;
    return Response.json({ error: "Payment could not be opened. Your bag is still saved." }, { status: 503 });
  }

  let response: NextResponse;
  if (result.status === "created") {
    const [pending] = await sql`
      update orders set stripe_checkout_session_id = ${result.session.id}
      where id = ${order.orderId} and payment_status = 'pending'
        and (stripe_checkout_session_id is null or stripe_checkout_session_id = ${result.session.id})
      returning id
    `;
    if (!pending) return Response.json({ error: "This payment is no longer available. Return to your bag to start again." }, { status: 409 });
    response = NextResponse.json({ confirmationUrl, clientSecret: result.session.client_secret }, { status: 201 });
  } else {
    response = NextResponse.json({
      error: "Payment could not be confirmed. Retry payment to continue with the same order.",
      retryOrderId: order.orderId,
    }, { status: 503 });
  }

  if (guestToken) {
    response.cookies.set(guestOrderCookieName(order.orderId), guestToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }
  return response;
}
