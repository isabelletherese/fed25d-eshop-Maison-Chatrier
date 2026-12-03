import Image from "next/image";
import Link from "next/link";
import { sek } from "@/lib/order-details";
import type { getShopperOrders } from "@/lib/shopper-orders";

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

export default function OrderCards({ orders }: { orders: Awaited<ReturnType<typeof getShopperOrders>> }) {
  return (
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
  );
}
