import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import { guestOrderCookieName, hashGuestOrderToken } from "@/lib/guest-order";
import { sek, uuidPattern } from "@/lib/order-details";
import { getSignedInShopper } from "@/lib/supabase/session";

export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-12">
      <Suspense fallback={<p>Loading order…</p>}>
        <Confirmation params={params} />
      </Suspense>
    </main>
  );
}

async function Confirmation({ params }: Pick<PageProps<"/orders/[id]">, "params">) {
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
  }[]>`
    select order_items.product_size_id, product_name, size, quantity, unit_price_ore,
      orders.promo_code, orders.discount_ore
    from order_items
    join orders on orders.id = order_items.order_id
    where orders.id = ${id}
      and (orders.user_id = ${shopper?.id ?? null} or (orders.user_id is null and orders.guest_token_hash = ${guestHash}))
    order by product_name, size, product_size_id
  `;
  if (items.length === 0) notFound();

  const { promo_code: promoCode, discount_ore: discountOre } = items[0];
  const totalOre = items.reduce((total, item) => total + item.quantity * item.unit_price_ore, 0) - discountOre;

  return (
    <>
      <h1 className="font-serif text-5xl">Order confirmation</h1>
      <p className="mt-4 break-all text-sm">Order number {id}</p>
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
      <Link href="/collection" className="mt-8 inline-block text-sm underline">Continue shopping</Link>
    </>
  );
}
