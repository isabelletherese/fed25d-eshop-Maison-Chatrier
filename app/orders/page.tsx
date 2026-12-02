import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import { sek } from "@/lib/order-details";
import { getSignedInShopper } from "@/lib/supabase/session";

type OrderItem = {
  productSizeId: string;
  name: string;
  photo: string;
  quantity: number;
  unitPriceOre: number;
};

const orderDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "Europe/Stockholm",
});

function orderStatus(placedAt: Date, now: number) {
  const hours = (now - placedAt.getTime()) / 3_600_000;
  if (hours < 1) return "Order placed";
  if (hours < 3) return "Processing";
  if (hours < 24) return "Shipped";
  return "Delivered";
}

export default function MyOrdersPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-5 py-12 sm:px-12">
      <Suspense fallback={<p>Loading orders…</p>}>
        <OrderHistory />
      </Suspense>
    </main>
  );
}

async function OrderHistory() {
  const shopper = await getSignedInShopper();
  if (!shopper) redirect("/sign-in");

  const orders = await sql<{
    id: string;
    placed_at: Date;
    viewed_at: Date;
    discount_ore: number;
    items: OrderItem[];
  }[]>`
    select orders.id, orders.placed_at, orders.discount_ore, statement_timestamp() as viewed_at,
      jsonb_agg(jsonb_build_object(
        'productSizeId', order_items.product_size_id,
        'name', order_items.product_name,
        'photo', products.photo_paths[1],
        'quantity', order_items.quantity,
        'unitPriceOre', order_items.unit_price_ore
      ) order by order_items.product_name, order_items.size, order_items.product_size_id) as items
    from orders
    join order_items on order_items.order_id = orders.id
    join product_sizes on product_sizes.id = order_items.product_size_id
    join products on products.id = product_sizes.product_id
    where orders.user_id = ${shopper.id}
    group by orders.id
    order by orders.placed_at desc, orders.id desc
  `;

  return (
    <>
      <h1 className="border-b border-stone-300 pb-8 font-serif text-5xl sm:text-6xl">My orders</h1>
      <div className="grid gap-8 pt-10 md:grid-cols-[minmax(10rem,252px)_minmax(0,1fr)] lg:gap-[68px]">
        <nav aria-label="Account" className="flex flex-col gap-3 text-xs">
          <Link href="/sign-in" className="px-5 py-4 hover:underline">Account overview</Link>
          <Link href="/orders" aria-current="page" className="border-l-2 border-[#532632] bg-[#ebe9e1] px-5 py-4 text-[#532632]">
            My orders
          </Link>
        </nav>
        <section aria-labelledby="previous-purchases">
          <h2 id="previous-purchases" className="mb-4 font-serif text-4xl">Previous purchases</h2>
          {orders.length === 0 ? (
            <p className="border border-stone-300 bg-[#faf9f6] p-6 text-sm">You haven’t placed any orders yet.</p>
          ) : (
            <ul className="grid gap-6">
              {orders.map((order) => {
                const pieces = order.items.reduce((total, item) => total + item.quantity, 0);
                const totalOre = order.items.reduce((total, item) => total + item.quantity * item.unitPriceOre, 0)
                  - order.discount_ore;
                const status = orderStatus(order.placed_at, order.viewed_at.getTime());

                return (
                  <li key={order.id}>
                    <Link
                      href={`/orders/${order.id}?from=history`}
                      aria-label={`View order ${order.id}`}
                      className="group block border border-stone-300 bg-[#faf9f6] px-5 py-6 hover:border-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-6"
                    >
                      <div className="grid grid-cols-2 items-start gap-3 text-xs lg:grid-cols-[14rem_1fr_6rem_minmax(5rem,auto)] lg:gap-8">
                        <span className="col-span-2 break-all lg:col-span-1">{order.id}</span>
                        <time className="text-stone-600" dateTime={order.placed_at.toISOString()}>
                          {orderDate.format(order.placed_at)}
                        </time>
                        <span className="text-right text-[0.65rem] uppercase text-[#465e47] lg:text-left">{status}</span>
                        <span className="lg:text-right">{sek.format(totalOre / 100)}</span>
                      </div>
                      <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
                        <div className="flex flex-wrap gap-2.5">
                          {order.items.map((item) => (
                            <Image key={item.productSizeId} src={item.photo} alt="" width={58} height={100} className="h-[100px] w-[58px] object-cover" />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-lg wrap-anywhere">{order.items.map((item) => item.name).join(" · ")}</p>
                          <p className="mt-2 text-xs text-stone-600">{pieces} {pieces === 1 ? "piece" : "pieces"}</p>
                        </div>
                        <span className="ml-auto w-full whitespace-nowrap text-right text-xs group-hover:underline group-focus-visible:underline sm:w-auto">
                          View order <span aria-hidden="true">↗</span>
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
