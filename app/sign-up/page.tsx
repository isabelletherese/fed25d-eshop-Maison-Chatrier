import Link from "next/link";
import { Suspense } from "react";
import SignUpForm from "./SignUpForm";

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main className="mx-auto w-full max-w-lg px-5 py-16">
      <h1 className="mb-6 font-serif text-4xl">Create an account</h1>
      <Suspense fallback={<p>Loading registration…</p>}>
        <Registration searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Registration({ searchParams }: Pick<PageProps<"/sign-up">, "searchParams">) {
  const { returnTo } = await searchParams;
  const checkout = returnTo === "/checkout" ? returnTo : undefined;
  return (
    <>
      <SignUpForm returnTo={checkout} />
      <Link
        href={{ pathname: "/sign-in", query: checkout ? { returnTo: checkout } : undefined }}
        className="mt-6 inline-block text-sm underline"
      >
        Sign in
      </Link>
    </>
  );
}
