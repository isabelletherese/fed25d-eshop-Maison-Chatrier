import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import { deliveryCountryCode } from "@/lib/order-details";
import { getShopperProfile } from "@/lib/shopper-profile";
import { getSignedInShopper } from "@/lib/supabase/session";
import CheckoutForm from "./CheckoutForm";
import "./checkout.css";

export default function CheckoutPage() {
  return (
    <div data-checkout-page className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-5 sm:px-12 lg:px-16">
      <header className="grid grid-cols-2 items-center gap-x-4 gap-y-3 border-b border-stone-300 py-6 sm:min-h-[122px] sm:grid-cols-3 sm:py-0">
        <Link href="/" className="col-span-2 row-start-1 justify-self-center text-center font-serif text-2xl uppercase sm:col-span-1 sm:col-start-2 sm:text-3xl lg:whitespace-nowrap">
          Maison Chatrier
        </Link>
        <Link href="/bag" className="w-fit text-xs hover:underline sm:col-start-1 sm:row-start-1">← Return to bag</Link>
        <p className="col-start-2 row-start-2 justify-self-end text-right text-[0.625rem] uppercase sm:col-start-3 sm:row-start-1 lg:mr-10">
          Secure checkout
        </p>
      </header>
      <main className="flex-1 pb-12 pt-8 lg:pt-[43px]">
        <Suspense fallback={<p role="status">Loading checkout…</p>}>
          <Checkout />
        </Suspense>
      </main>
      <footer className="border-t border-stone-300 py-10 text-[0.6875rem]">
        © 2026 Maison Chatrier
      </footer>
    </div>
  );
}

async function Checkout() {
  await connection();
  const shopper = await getSignedInShopper();

  const profile = shopper ? await getShopperProfile(shopper.id) : undefined;
  const addresses = shopper ? await sql<{
    full_name: string;
    street_address: string;
    postcode: string;
    city: string;
    phone_number: string | null;
    is_preferred: boolean;
  }[]>`
    select full_name, street_address, postcode, city, phone_number, is_preferred
    from shipping_addresses
    where user_id = ${shopper.id} and country_code = ${deliveryCountryCode}
    order by is_preferred desc
    limit 2
  ` : [];
  const [firstAddress] = addresses;
  const address = firstAddress?.is_preferred || addresses.length === 1 ? firstAddress : undefined;
  const fullName = profile?.full_name ?? address?.full_name;
  const [firstName, ...lastName] = fullName?.trim().split(/\s+/) ?? [];
  const shipping = {
    firstName,
    lastName: lastName.join(" "),
    streetAddress: address?.street_address,
    postcode: address ? `${address.postcode.slice(0, 3)} ${address.postcode.slice(3)}` : undefined,
    city: address?.city,
    phoneNumber: profile?.phone_number ?? address?.phone_number ?? "",
  };

  return (
    <CheckoutForm accountEmail={shopper?.email} shipping={shipping}>
      <div className="lg:pt-1">
        <h1 className="font-serif text-5xl leading-none sm:text-6xl">Checkout</h1>
        <nav aria-label="Checkout sections" className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.625rem] uppercase">
          <a href="#checkout-details" className="hover:underline">01 Details</a>
          <span aria-hidden="true">—</span>
          <a href="#checkout-delivery" className="hover:underline">02 Delivery</a>
          <span aria-hidden="true">—</span>
          <a href="#checkout-payment" className="hover:underline">03 Payment</a>
        </nav>
      </div>
    </CheckoutForm>
  );
}
