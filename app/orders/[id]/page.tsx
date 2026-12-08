import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import { guestOrderCookieName, hashGuestOrderToken } from "@/lib/guest-order";
import { paymentStatusLabel, sek, uuidPattern } from "@/lib/order-details";
import { getSignedInShopper } from "@/lib/supabase/session";
import CheckoutBag from "./CheckoutBag";

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-12">
      <Suspense fallback={<p>Loading order…</p>}>
        <Confirmation params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Confirmation({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const shopper = await getSignedInShopper();
  const guestHash = hashGuestOrderToken((await cookies()).get(guestOrderCookieName(id))?.value);
  if (!shopper && !guestHash) notFound();

  const items = await sql<{
    product_size_id: string;
    product_name: string;
    size: string;
    quantity: number;
    unit_price_ore: number;
    promo_code: string | null;
    discount_ore: number;
    user_id: string | null;
    payment_status: string | null;
    preferred_address_save_status: string | null;
  }[]>`
    select order_items.product_size_id, product_name, size, quantity, unit_price_ore,
      orders.promo_code, orders.discount_ore, orders.user_id, orders.payment_status, orders.preferred_address_save_status
    from order_items
    join orders on orders.id = order_items.order_id
    where orders.id = ${id}
      and (orders.user_id = ${shopper?.id ?? null} or (orders.user_id is null and orders.guest_token_hash = ${guestHash}))
    order by product_name, size, product_size_id
  `;
  if (items.length === 0) notFound();

  const { from } = await searchParams;
  const fromHistory = from === "history" && items[0].user_id !== null;
  const { promo_code: promoCode, discount_ore: discountOre } = items[0];
  const paymentStatus = paymentStatusLabel(items[0].payment_status);
  const totalOre = items.reduce((total, item) => total + item.quantity * item.unit_price_ore, 0) - discountOre;

  return (
    <>
      <Link
        href={fromHistory ? "/orders" : "/"}
        className="mb-6 inline-block text-sm underline underline-offset-4"
      >
        {fromHistory ? "Back to My orders" : "Back to home"}
      </Link>
      <h1 className="font-serif text-5xl">Order confirmation</h1>
      <p className="mt-4 break-all text-sm">Order number {id}</p>
      {paymentStatus && <p className="mt-2 text-sm">Payment status <strong>{paymentStatus}</strong></p>}
      {items[0].preferred_address_save_status === "failed" && (
        <p className="mt-2 text-sm">Your default shipping address could not be updated.</p>
      )}
      {!fromHistory && <CheckoutBag
        confirmationUrl={`/orders/${id}`}
        paymentStatus={items[0].payment_status}
        purchasedItems={items.map(({ product_size_id, quantity }) => ({ productSizeId: product_size_id, quantity }))}
      />}
      <ul className="mt-8 border-t border-stone-300">
        {items.map((item) => (
          <li key={item.product_size_id} className="flex flex-wrap justify-between gap-4 border-b border-stone-300 py-5">
            <div>
              <h2 className="font-serif text-2xl">{item.product_name}</h2>
              <p className="mt-1 text-sm text-stone-600">Size {item.size} · Quantity {item.quantity}</p>
            </div>
            <p className="text-sm">{sek.format(item.unit_price_ore / 100)} each</p>
          </li>
        ))}
      </ul>
      {promoCode && (
        <p className="mt-6 flex justify-between gap-4 text-sm">
          <span>Discount ({promoCode})</span><span>{sek.format(-discountOre / 100)}</span>
        </p>
      )}
      <p className="mt-6 flex justify-between text-xl"><span>Total</span><strong>{sek.format(totalOre / 100)}</strong></p>
    </>
  );
}
