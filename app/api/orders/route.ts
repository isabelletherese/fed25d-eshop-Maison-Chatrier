import { NextResponse } from "next/server";
import type { BagItem } from "@/lib/bag";
import { sql } from "@/lib/db";
import { guestOrderCookieName, hashGuestOrderToken, makeGuestOrderToken } from "@/lib/guest-order";
import { checkoutEmailPattern, deliveryCountryCode, deliveryFields, giftNoteLimit, uuidPattern } from "@/lib/order-details";
import { demoDiscountOre, demoPromoCode, isDemoPromoCode } from "@/lib/promo";
import { getSignedInShopper } from "@/lib/supabase/session";

export async function POST(request: Request) {
  const shopper = await getSignedInShopper();

  const body = await request.json().catch(() => null);
  if (body?.countryCode !== undefined && body.countryCode !== deliveryCountryCode) {
    return Response.json({ error: "We only deliver within Sweden." }, { status: 400 });
  }
  const fields: string[] = deliveryFields
    .filter(({ name }) => typeof body?.[name] !== "string" || !body[name].trim())
    .map(({ name }) => name);
  const contactEmail = shopper?.email ?? (typeof body?.contactEmail === "string" ? body.contactEmail.trim() : "");
  if (!shopper && !checkoutEmailPattern.test(contactEmail)) fields.unshift("contactEmail");
  if (fields.length > 0) return Response.json({ fields }, { status: 400 });

  const isGift = body.isGift === true;
  const giftNote = isGift && typeof body.giftNote === "string" ? body.giftNote.trim() : "";
  if (giftNote.length > giftNoteLimit) return Response.json({ error: "The gift note is too long." }, { status: 400 });

  const code = body.promoCode ?? "";
  if (typeof code !== "string" || (code.trim() && !isDemoPromoCode(code))) {
    return Response.json({ error: "That promotional code is invalid." }, { status: 400 });
  }
  const promoCode = isDemoPromoCode(code) ? demoPromoCode : null;
  const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() || null : null;
  const fullName = `${body.firstName.trim()} ${body.lastName.trim()}`;
  const guestToken = shopper ? undefined : makeGuestOrderToken();

  const items: BagItem[] = body.items;
  if (!Array.isArray(items) || items.length === 0 || items.some((item) =>
    typeof item?.productSizeId !== "string" || !uuidPattern.test(item.productSizeId)
    || !Number.isSafeInteger(item.quantity) || item.quantity < 1
  )) {
    return Response.json({ error: "Add an item to your bag before placing an order." }, { status: 400 });
  }

  const quantities = new Map<string, number>();
  for (const { productSizeId, quantity } of items) {
    const id = productSizeId.toLowerCase();
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
  }

  const result = await sql.begin(async (transaction) => {
    const ids = [...quantities.keys()];
    // Lock sizes in a consistent order so two checkouts can safely share stock.
    const sizes = await transaction<{
      id: string;
      size: string;
      stock: number;
      name: string;
      price_ore: number;
    }[]>`
      select product_sizes.id, product_sizes.size, product_sizes.stock, products.name, products.price_ore
      from product_sizes
      join products on products.id = product_sizes.product_id
      where product_sizes.id in ${transaction(ids)}
      order by product_sizes.id
      for update of product_sizes
    `;

    if (sizes.length !== ids.length) {
      return { status: 409, body: { error: "An item in your bag is no longer available." } };
    }

    const shortage = sizes.find((size) => size.stock < quantities.get(size.id)!);
    if (shortage) {
      return {
        status: 409,
        body: {
          error: `There is not enough stock for ${shortage.name}, size ${shortage.size}.`,
          productName: shortage.name,
          size: shortage.size,
        },
      };
    }

    const subtotalOre = sizes.reduce((total, size) => total + size.price_ore * quantities.get(size.id)!, 0);
    const discountOre = promoCode ? demoDiscountOre(subtotalOre) : 0;
    const [order] = await transaction<{ id: string }[]>`
      insert into orders (user_id, full_name, street_address, postcode, city, phone_number, promo_code, discount_ore,
        contact_email, guest_token_hash, is_gift, gift_note)
      values (${shopper?.id ?? null}, ${fullName}, ${body.streetAddress.trim()},
        ${body.postcode.trim()}, ${body.city.trim()}, ${phoneNumber}, ${promoCode}, ${discountOre},
        ${contactEmail}, ${hashGuestOrderToken(guestToken)}, ${isGift}, ${giftNote || null})
      returning id
    `;

    for (const size of sizes) {
      const quantity = quantities.get(size.id)!;
      await transaction`
        insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
        values (${order.id}, ${size.id}, ${size.name}, ${size.size}, ${size.price_ore}, ${quantity})
      `;
      await transaction`update product_sizes set stock = stock - ${quantity} where id = ${size.id}`;
    }

    return { status: 201, orderId: order.id, body: { confirmationUrl: `/orders/${order.id}` } };
  });

  const response = NextResponse.json(result.body, { status: result.status });
  if (guestToken && result.orderId) {
    response.cookies.set(guestOrderCookieName(result.orderId), guestToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: `/orders/${result.orderId}`,
    });
  }
  return response;
}
