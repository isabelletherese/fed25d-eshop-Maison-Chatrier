import { redirect } from "next/navigation";
import { Suspense } from "react";
import AccountMenu from "@/app/account/AccountMenu";
import { sql } from "@/lib/db";
import { deliveryCountryCode } from "@/lib/order-details";
import { getSignedInShopper } from "@/lib/supabase/session";
import AddAddressForm from "./AddAddressForm";
import AddressCard from "./AddressCard";

type ShippingAddress = {
  id: string;
  is_preferred: boolean;
  full_name: string;
  street_address: string;
  postcode: string | null;
  region: string | null;
  city: string;
  phone_number: string | null;
};

export default function AddressBookPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-5 py-12 sm:px-12">
      <Suspense fallback={<p>Loading address book…</p>}>
        <AddressBook />
      </Suspense>
    </main>
  );
}

async function AddressBook() {
  const shopper = await getSignedInShopper();
  if (!shopper) redirect("/sign-in");

  const addresses = await sql<ShippingAddress[]>`
    select id, full_name, street_address, postcode, city, phone_number, region, is_preferred
    from shipping_addresses
    where user_id = ${shopper.id} and country_code = ${deliveryCountryCode}
    order by created_at desc, id desc
  `;

  return (
    <>
      <h1 className="border-b border-stone-300 pb-8 font-serif text-5xl sm:text-6xl">Address book</h1>
      <div className="grid gap-8 pt-10 md:grid-cols-[minmax(10rem,252px)_minmax(0,1fr)] lg:gap-[68px]">
        <AccountMenu currentPath="/account/address-book" />
        <div className="grid min-w-0 content-start gap-6">
          {addresses.length === 0 && <p className="text-sm text-stone-600">No saved addresses yet</p>}
          <AddAddressForm />
          {addresses.length > 0 && (
            <ul aria-label="Saved shipping addresses" className="grid gap-6 lg:grid-cols-2">
              {addresses.map((address) => {
                const postcode = address.postcode
                  ? `${address.postcode.slice(0, 3)} ${address.postcode.slice(3)}`
                  : address.postcode;
                return (
                  <AddressCard
                    key={address.id}
                    addressId={address.id}
                    isPreferred={addresses.length === 1 || address.is_preferred}
                    isOnlyAddress={addresses.length === 1}
                    address={{
                      fullName: address.full_name,
                      streetAddress: address.street_address,
                      postcode: postcode ?? "",
                      city: address.city,
                      phoneNumber: address.phone_number ?? "",
                    }}>
                    <p>{address.street_address}</p>
                    <p>{[postcode, address.city].filter(Boolean).join(" ")}</p>
                    {address.region && <p>{address.region}</p>}
                    <p>Sweden</p>
                    {address.phone_number && <p className="mt-2 text-stone-600">{address.phone_number}</p>}
                  </AddressCard>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
