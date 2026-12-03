import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import OrderCards from "@/app/_components/OrderCards";
import SignOutButton from "@/app/sign-in/SignOutButton";
import { getShopperOrders } from "@/lib/shopper-orders";
import { getSignedInShopper } from "@/lib/supabase/session";

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-5 pb-8 pt-12 sm:px-12">
      <Suspense fallback={<p>Loading account…</p>}>
        <AccountOverview />
      </Suspense>
    </main>
  );
}

async function AccountOverview() {
  const shopper = await getSignedInShopper();
  if (!shopper) redirect("/sign-in");

  const orders = await getShopperOrders(shopper.id, 2);
  const latestOrder = orders[0];
  const firstName = latestOrder?.full_name.trim().split(/\s+/)[0];

  return (
    <>
      <header className="border-b border-stone-300 pb-8 sm:pb-9">
        <p className="mb-6 text-[0.65rem] uppercase">Your personal Maison</p>
        <h1 className="font-serif text-5xl wrap-anywhere sm:text-6xl">{firstName ? `Welcome back, ${firstName}.` : "Welcome back."}</h1>
        <p className="mt-4 text-sm text-stone-600">Your details, your wardrobe, your world.</p>
      </header>

      <div className="grid gap-x-8 gap-y-8 pt-10 md:grid-cols-[minmax(10rem,252px)_minmax(0,1fr)] lg:gap-x-[68px]">
        <nav aria-label="Account" className="flex flex-col items-stretch gap-3 text-xs md:col-start-1 md:row-start-1">
          <Link href="/account" aria-current="page" className="border-l-2 border-[#532632] bg-[#ebe9e1] px-5 py-4 text-[#532632]">
            Account overview
          </Link>
          <Link href="/orders" className="px-5 py-4 hover:underline">My orders</Link>
          <button type="button" disabled className="px-5 py-4 text-left text-stone-600">Personal details</button>
          <button type="button" disabled className="px-5 py-4 text-left text-stone-600">Address book</button>
          <button type="button" disabled className="px-5 py-4 text-left text-stone-600">Wishlist</button>
          <div className="px-5 py-4 text-left"><SignOutButton /></div>
        </nav>

        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
          <section aria-labelledby="your-profile">
            <h2 id="your-profile" className="mb-4 font-serif text-4xl">Your profile</h2>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="min-h-[205px] border border-stone-300 bg-[#faf9f6] p-6 text-sm">
                <div className="mb-6 flex items-baseline justify-between gap-3">
                  <h3 className="text-[0.65rem] uppercase">Personal details</h3>
                  <button type="button" disabled aria-label="Edit personal details" className="text-xs text-stone-600">
                    Edit <span aria-hidden="true">↗</span>
                  </button>
                </div>
                <p className="wrap-anywhere">{shopper.email}</p>
                {latestOrder && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs text-stone-600">Details from your latest order</p>
                    <p className="font-serif text-2xl">{latestOrder.full_name}</p>
                    {latestOrder.phone_number && <p className="mt-2 text-stone-600">{latestOrder.phone_number}</p>}
                  </div>
                )}
              </div>
              <div className="min-h-[205px] border border-stone-300 bg-[#faf9f6] p-6 text-sm">
                <div className="mb-6 flex items-baseline justify-between gap-3">
                  <h3 className="text-[0.65rem] uppercase">Last shipping address</h3>
                  <button type="button" disabled aria-label="Edit last shipping address" className="text-xs text-stone-600">
                    Edit <span aria-hidden="true">↗</span>
                  </button>
                </div>
                {latestOrder ? (
                  <>
                    <p className="mb-3">{latestOrder.full_name}</p>
                    <p className="text-stone-600">{latestOrder.street_address}</p>
                    <p className="text-stone-600">{latestOrder.postcode} {latestOrder.city}</p>
                  </>
                ) : <p className="text-stone-600">No shipping address yet.</p>}
              </div>
            </div>
          </section>

          <section aria-labelledby="previous-purchases" className="mt-14">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="previous-purchases" className="font-serif text-4xl">Previous purchases</h2>
              <Link href="/orders" className="text-xs hover:underline">View all orders <span aria-hidden="true">↗</span></Link>
            </div>
            {orders.length > 0 && <OrderCards orders={orders} />}
          </section>

          <section className="mt-10 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">A wardrobe made to last.</h2>
            <p className="text-xs">Discover how to care for your Maison pieces</p>
          </section>
        </div>

        <section className="px-4 text-xs md:col-start-1 md:row-start-2 md:self-start">
          <h2 className="mb-5 text-[0.65rem] uppercase">We are here for you</h2>
          <p className="max-w-44 text-stone-600">Your dedicated client advisor can help with every detail.</p>
          <p className="mt-6">Contact the Maison</p>
        </section>
      </div>
    </>
  );
}
