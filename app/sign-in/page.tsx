import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSignedInShopper } from "@/lib/supabase/session";
import SignInForm from "./SignInForm";
import SignOutButton from "./SignOutButton";

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="mx-auto w-full max-w-lg px-5 py-16">
      <Suspense fallback={<p>Loading account…</p>}>
        <Account searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Account({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { returnTo: destination } = await searchParams;
  const returnTo = destination === "/checkout" ? destination : undefined;
  const shopper = await getSignedInShopper();

  if (shopper && !returnTo) redirect("/account");

  if (shopper) {
    return (
      <>
        <h1 className="mb-4 font-serif text-4xl">My account</h1>
        <p>{shopper.email}</p>
        <div className="mt-6 flex flex-wrap gap-6 text-sm">
          {returnTo && <Link href={returnTo} className="underline">Continue to checkout</Link>}
          <Link href="/orders" className="underline">My orders</Link>
          <SignOutButton />
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="mb-6 font-serif text-4xl">Sign in</h1>
      <SignInForm returnTo={returnTo} />
      <Link
        href={{ pathname: "/sign-up", query: returnTo ? { returnTo } : undefined }}
        className="mt-6 inline-block text-sm underline"
      >
        Create an account
      </Link>
    </>
  );
}
