"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Checkout = {
  mount(element: HTMLElement): void;
  destroy(): void;
};
type StripeWindow = Window & {
  Stripe?: (key: string) => {
    initEmbeddedCheckout(options: { clientSecret: string }): Promise<Checkout>;
  };
};

export default function EmbeddedPayment({ clientSecret }: { clientSecret: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    let checkout: Checkout | undefined;

    async function mountPayment() {
      try {
        const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
        const stripe = (window as StripeWindow).Stripe;
        if (!key?.startsWith("pk_test_") || !stripe) throw new Error("Missing Stripe test configuration.");
        checkout = await stripe(key).initEmbeddedCheckout({ clientSecret });
        if (active && container.current) {
          checkout.mount(container.current);
          setMounted(true);
        } else {
          checkout.destroy();
        }
      } catch {
        if (active) setFailed(true);
      }
    }

    void mountPayment();
    return () => {
      active = false;
      checkout?.destroy();
    };
  }, [ready, clientSecret]);

  return (
    <>
      <Script src="https://js.stripe.com/clover/stripe.js" onReady={() => setReady(true)} onError={() => setFailed(true)} />
      {failed && <p role="alert" className="mt-4 text-sm text-red-700">Stripe Checkout could not load. Your bag is still saved.</p>}
      {!mounted && !failed && <p role="status" className="mt-4 text-sm">Loading secure payment…</p>}
      <div ref={container} className="mt-4 min-w-0" />
    </>
  );
}
