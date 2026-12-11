import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Delivery & returns | Maison Chatrier",
  description: "Complimentary delivery within Sweden, signature packaging, and returns at Maison Chatrier.",
};

export default function DeliveryAndReturnsPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="font-serif text-4xl sm:text-6xl">Delivery &amp; returns</h1>
      <section className="mt-8">
        <h2 id="delivery" className="font-serif text-2xl">Complimentary Delivery</h2>
        <p className="mt-3 leading-relaxed">
          Delivery is limited to Sweden. Shipping is complimentary on every order, and
          your pieces arrive in our signature packaging.
        </p>
      </section>
      <section className="mt-8">
        <h2 id="returns" className="font-serif text-2xl">Thoughtful Returns</h2>
        <p className="mt-3 leading-relaxed">
          Maison Chatrier offers a 30-day return window.
        </p>
      </section>
    </main>
  );
}
