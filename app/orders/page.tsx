import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import OrderCards from "@/app/_components/OrderCards";
import { getShopperOrders } from "@/lib/shopper-orders";
import { getSignedInShopper } from "@/lib/supabase/session";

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

  const orders = await getShopperOrders(shopper.id);

  return (
    <>
      <h1 className="border-b border-stone-300 pb-8 font-serif text-5xl sm:text-6xl">My orders</h1>
      <div className="grid gap-8 pt-10 md:grid-cols-[minmax(10rem,252px)_minmax(0,1fr)] lg:gap-[68px]">
        <nav aria-label="Account" className="flex flex-col gap-3 text-xs">
          <Link href="/account" className="px-5 py-4 hover:underline">Account overview</Link>
          <Link href="/orders" aria-current="page" className="border-l-2 border-[#532632] bg-[#ebe9e1] px-5 py-4 text-[#532632]">
            My orders
          </Link>
        </nav>
        <section aria-labelledby="previous-purchases">
          <h2 id="previous-purchases" className="mb-4 font-serif text-4xl">Previous purchases</h2>
          {orders.length === 0 ? (
            <p className="border border-stone-300 bg-[#faf9f6] p-6 text-sm">You haven’t placed any orders yet.</p>
          ) : (
            <OrderCards orders={orders} />
          )}
        </section>
      </div>
    </>
  );
}
