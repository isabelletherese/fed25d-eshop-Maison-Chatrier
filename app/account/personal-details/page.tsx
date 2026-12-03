import { redirect } from "next/navigation";
import { Suspense } from "react";
import AccountMenu from "@/app/account/AccountMenu";
import { sql } from "@/lib/db";
import { getShopperProfile } from "@/lib/shopper-profile";
import { getSignedInShopper } from "@/lib/supabase/session";
import EmailChangeForm from "./EmailChangeForm";
import ProfileForm from "./ProfileForm";

export default function PersonalDetailsPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-5 py-12 sm:px-12">
      <Suspense fallback={<p>Loading personal details…</p>}>
        <PersonalDetails />
      </Suspense>
    </main>
  );
}

async function PersonalDetails() {
  const shopper = await getSignedInShopper();
  if (!shopper) redirect("/sign-in");

  const profile = await getShopperProfile(shopper.id);
  const [latestOrder] = profile ? [] : await sql<{ full_name: string; phone_number: string | null }[]>`
    select full_name, phone_number from orders
    where user_id = ${shopper.id}
    order by placed_at desc, id desc
    limit 1
  `;
  const details = profile ?? latestOrder;

  return (
    <>
      <h1 className="border-b border-stone-300 pb-8 font-serif text-5xl sm:text-6xl">Personal details</h1>
      <div className="grid gap-8 pt-10 md:grid-cols-[minmax(10rem,252px)_minmax(0,1fr)] lg:gap-[68px]">
        <AccountMenu currentPath="/account/personal-details" />
        <div className="grid min-w-0 content-start gap-6">
          <section aria-labelledby="profile-details" className="border border-stone-300 bg-[#faf9f6] p-5 sm:p-8">
            <h2 id="profile-details" className="mb-5 font-serif text-4xl">Your profile</h2>
            <dl className="text-sm">
              <dt className="mb-2">Account email</dt>
              <dd className="wrap-anywhere text-stone-600">{shopper.email}</dd>
            </dl>
            {latestOrder && <p className="mt-5 text-sm text-stone-600">Name and phone from your latest order.</p>}
            <ProfileForm fullName={details?.full_name ?? ""} phoneNumber={details?.phone_number ?? ""} />
          </section>
          <section aria-labelledby="change-email" className="border border-stone-300 bg-[#faf9f6] p-5 sm:p-8">
            <h2 id="change-email" className="font-serif text-4xl">Change email address</h2>
            <EmailChangeForm pendingEmail={shopper.pendingEmail} />
          </section>
        </div>
      </div>
    </>
  );
}
