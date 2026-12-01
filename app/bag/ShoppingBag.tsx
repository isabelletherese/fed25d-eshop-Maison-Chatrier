"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { type BagItem, type BagQuote, bagStockMessage, readBag, readBagGift, readBagPromo, saveBag, saveBagGift, saveBagPromo } from "@/lib/bag";
import { demoDiscountOre, demoPromoCode, isDemoPromoCode } from "@/lib/promo";

const sek = new Intl.NumberFormat("en-SE", { style: "currency", currency: "SEK" });

export default function ShoppingBag({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[] | null>(null);
  const [quote, setQuote] = useState<BagQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuote() {
      try {
        const response = await fetch("/api/bag/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: items ?? readBag() }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Quote failed");
        const nextQuote: BagQuote = await response.json();
        if (!controller.signal.aborted) setQuote(nextQuote);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadQuote();
    return () => controller.abort();
  }, [items]);

  function changeQuantity(productSizeId: string, quantity: number) {
    const nextItems = readBag().flatMap((item) => {
      if (item.productSizeId !== productSizeId) return [item];
      return quantity === 0 ? [] : [{ productSizeId, quantity }];
    });
    saveBag(nextItems);
    setFailed(false);
    setLoading(true);
    setItems(nextItems);
  }

  const pieceCount = quote?.lines.reduce((count, line) => count + line.quantity, 0);

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center gap-x-12 gap-y-4">
        {children}
        {pieceCount !== undefined && (
          <p className="text-xs text-stone-600 lg:translate-y-1.5 xl:ml-12">
            {pieceCount} {pieceCount === 1 ? "piece" : "pieces"}
          </p>
        )}
        <Link href="/collection" className="inline-flex items-center gap-1.5 text-xs hover:underline sm:ml-auto lg:mr-8 lg:translate-y-1.5">
          Continue shopping <span aria-hidden="true" className="text-xl font-bold leading-none">↗</span>
        </Link>
      </div>
      {!quote && loading && <p role="status">Loading your bag…</p>}
      {failed && <p role="alert">Prices could not be loaded. Refresh to try again.</p>}
      {!failed && quote?.lines.length === 0 && <p>Your shopping bag is empty.</p>}
      {!failed && quote && quote.lines.length > 0 && (
        <BagContents quote={quote} loading={loading} changeQuantity={changeQuantity} />
      )}
    </>
  );
}

function BagContents({ quote, loading, changeQuantity }: {
  quote: BagQuote;
  loading: boolean;
  changeQuantity: (productSizeId: string, quantity: number) => void;
}) {
  const [promoApplied, setPromoApplied] = useState(() => isDemoPromoCode(readBagPromo()));
  const [isGift, setIsGift] = useState(readBagGift);
  const [promoError, setPromoError] = useState(false);
  const discountOre = promoApplied ? demoDiscountOre(quote.totalOre) : 0;
  const subtotal = sek.format(quote.totalOre / 100);
  const total = sek.format((quote.totalOre - discountOre) / 100);

  function submitPromo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    if (typeof code !== "string" || !isDemoPromoCode(code)) {
      setPromoError(true);
      return;
    }
    setPromoError(false);
    saveBagPromo(demoPromoCode);
    setPromoApplied(true);
  }

  function removePromo() {
    saveBagPromo(null);
    setPromoApplied(false);
    setPromoError(false);
  }
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,52fr)_minmax(0,27fr)] lg:gap-14 xl:gap-20" aria-busy={loading}>
      <div>
        <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_6.5rem_6rem] gap-7 pb-4 pt-1 text-[0.625rem] uppercase sm:grid">
          <span>Piece</span>
          <span className="pl-2">Quantity</span>
          <span className="text-center">Price</span>
        </div>
        <ul className="border-t border-stone-300">
          {quote.lines.map((line) => (
            <li key={line.productSizeId} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-stone-300 py-6 sm:grid-cols-[auto_minmax(0,1fr)_6.5rem_6rem] sm:gap-7">
              <Image src={line.photoPath} alt="" width={148} height={196}
                className="row-span-3 aspect-[148/196] w-24 object-cover sm:row-span-1 sm:w-[148px]" />
              <div className="flex flex-col items-start sm:pb-3 sm:pt-4">
                <h2 className="font-serif text-2xl">{line.name}</h2>
                <p className="mt-2 text-xs text-stone-600">{line.color} / Size {line.size}</p>
                {line.quantity > line.stock && (
                  <p role="status" className="mt-2 text-xs text-red-700">{bagStockMessage(line)}</p>
                )}
                <button type="button" disabled={loading} className="mt-3 text-xs hover:underline sm:mt-auto"
                  aria-label={`Remove ${line.name}, size ${line.size}`}
                  onClick={() => changeQuantity(line.productSizeId, 0)}>Remove</button>
              </div>
              <div className="flex h-10 w-[6.5rem] items-center justify-between self-start border border-stone-300 text-xs sm:mt-5">
                <button type="button" className="h-full px-3 disabled:opacity-40" disabled={loading || line.quantity === 1}
                  aria-label={`Decrease quantity of ${line.name}, size ${line.size}`}
                  onClick={() => changeQuantity(line.productSizeId, line.quantity - 1)}>−</button>
                <span aria-label="Quantity">{line.quantity}</span>
                <button type="button" className="h-full px-3 disabled:opacity-40" disabled={loading || line.quantity >= line.stock}
                  aria-label={`Increase quantity of ${line.name}, size ${line.size}`}
                  onClick={() => changeQuantity(line.productSizeId, line.quantity + 1)}>+</button>
              </div>
              <div className="text-sm tabular-nums sm:pt-7 sm:text-center">
                <p>{sek.format(line.lineTotalOre / 100)}</p>
                {line.quantity > 1 && (
                  <p className="mt-1 text-xs text-stone-600">{sek.format(line.unitPriceOre / 100)} each</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <label className="mt-10 flex w-fit items-start gap-3.5 text-xs sm:mt-[3.875rem]">
          <input type="checkbox" className="h-4 w-4 shrink-0 accent-ink" checked={isGift}
            onChange={(event) => {
              saveBagGift(event.target.checked);
              setIsGift(event.target.checked);
            }} />
          <span>
            Make it a gift
            <span className="mt-2.5 block text-[0.6875rem] leading-4 text-stone-600">
              Your pieces arrive in our signature packaging. Add a personal note at checkout.
            </span>
          </span>
        </label>
      </div>
      <section className="bg-[#ebe9e1] px-6 pb-14 pt-9 sm:px-8 lg:pb-[5.25rem]" aria-labelledby="order-summary">
        <h2 id="order-summary" className="font-serif text-3xl">Order summary</h2>
        <dl className="mt-7 space-y-5 text-sm">
          <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{subtotal}</dd></div>
          <div className="flex justify-between gap-4"><dt>Delivery</dt><dd>Complimentary</dd></div>
          {promoApplied && (
            <div className="flex justify-between gap-4">
              <dt className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                Discount ({demoPromoCode})
                <button type="button" className="cursor-pointer text-xs underline underline-offset-2"
                  aria-label={`Remove promotional code ${demoPromoCode}`} onClick={removePromo}>
                  Remove
                </button>
              </dt>
              <dd>{sek.format(-discountOre / 100)}</dd>
            </div>
          )}
        </dl>
        <div className="mt-8 flex items-baseline justify-between gap-4 border-t border-stone-300 pt-5 text-lg" aria-live="polite">
          <span>Total</span>
          <strong className="text-2xl font-normal tabular-nums">{total}</strong>
        </div>
        <p className="mt-2 text-[0.6875rem] text-stone-600">Including all taxes</p>
        <Link href="/checkout" className="mt-7 block bg-[#191f20] px-4 py-[18px] text-center text-xs uppercase text-white">
          Proceed to checkout →
        </Link>
        <p className="mt-5 px-2.5 text-[0.625rem] leading-4 text-stone-600">
          Secure payment · Visa, Mastercard, Amex, PayPal
        </p>
        <details className="group mt-8 border-t border-stone-300 pt-6 text-xs">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
            Have a promotional code?
            <span aria-hidden="true" className="px-1 text-base leading-none group-open:hidden">+</span>
            <span aria-hidden="true" className="hidden px-1 text-base leading-none group-open:inline">−</span>
          </summary>
          <form className="mt-4" onSubmit={submitPromo}>
            <label htmlFor="promo-code" className="sr-only">Promotional code</label>
            <div className="flex gap-2">
              <input id="promo-code" name="code" placeholder="Enter code"
                aria-invalid={promoError} aria-describedby={promoError ? "promo-error" : undefined}
                className="min-w-0 flex-1 border border-stone-400 bg-white px-3 py-2.5" />
              <button type="submit" className="bg-[#191f20] px-4 py-2.5 text-white">Apply</button>
            </div>
            {promoError && <p id="promo-error" role="alert" className="mt-2 text-red-700">That promotional code is invalid.</p>}
          </form>
        </details>
      </section>
    </div>
  );
}
