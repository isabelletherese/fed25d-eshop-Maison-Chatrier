"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { type BagItem, type BagQuote, bagStockMessage, readBag, readBagGift, readBagPromo, saveBagPromo } from "@/lib/bag";
import { checkoutEmailPattern, deliveryCountryCode, deliveryFields, giftNoteLimit, sek } from "@/lib/order-details";
import { demoDiscountOre, demoPromoCode, isDemoPromoCode } from "@/lib/promo";

import EmbeddedPayment from "./EmbeddedPayment";

const fieldClass = "mt-2 w-full border border-stone-400 bg-white/40 px-3.5 py-3 text-sm aria-invalid:border-red-700";

function validateField(field: HTMLInputElement) {
  const value = field.value.trim();
  field.setCustomValidity("");
  let message = "";
  if (field.required && !value) {
    message = `${field.dataset.validationLabel} is required.`;
  } else if (field.id === "contactEmail" && !checkoutEmailPattern.test(value)) {
    message = "Enter a valid email address.";
  } else if (field.validity.patternMismatch) {
    message = field.title;
  } else if (field.id === "phoneNumber" && value &&
    (!/^\+?[\d ().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, "")))) {
    message = "Enter a valid phone number.";
  }
  field.setCustomValidity(message);
  return message;
}

type CheckoutFormProps = {
  children: ReactNode;
  accountEmail?: string;
  shipping?: Partial<Record<(typeof deliveryFields)[number]["name"] | "phoneNumber", string>>;
};

export default function CheckoutForm({ children, accountEmail, shipping }: CheckoutFormProps) {
  const router = useRouter();
  const [review, setReview] = useState<{ items: BagItem[]; quote: BagQuote } | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [payment, setPayment] = useState<{ clientSecret: string; confirmationUrl: string } | null>(null);
  const quote = review?.quote;
  const hasShortage = quote?.lines.some((line) => line.quantity > line.stock) ?? false;
  const pieceCount = quote?.lines.reduce((count, item) => count + item.quantity, 0) ?? 0;
  const subtotalOre = quote?.totalOre ?? 0;
  const discountOre = promoApplied ? demoDiscountOre(subtotalOre) : 0;
  const total = sek.format((subtotalOre - discountOre) / 100);

  useEffect(() => {
    const controller = new AbortController();
    async function loadQuote() {
      try {
        const items = readBag();
        const response = await fetch("/api/bag/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Quote failed");
        const nextQuote = await response.json();
        if (!controller.signal.aborted) {
          setReview({ items, quote: nextQuote });
          setPromoApplied(isDemoPromoCode(readBagPromo()));
          setIsGift(readBagGift());
        }
      } catch {
        if (!controller.signal.aborted) setError("Prices could not be loaded. Refresh to try again.");
      }
    }
    void loadQuote();
    return () => controller.abort();
  }, []);

  function validationAttributes(id: string, label: string) {
    return {
      id,
      "data-validation-label": label,
      "aria-invalid": Boolean(fieldErrors[id]),
      "aria-describedby": fieldErrors[id] ? `${id}-error` : undefined,
    };
  }

  function renderFieldError(id: string) {
    if (!fieldErrors[id]) return null;
    return <span id={`${id}-error`} role="alert" className="mt-1 block text-xs normal-case text-red-700">{fieldErrors[id]}</span>;
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || hasShortage || payment || placing) return;
    const form = event.currentTarget;
    const fields = [...form.querySelectorAll<HTMLInputElement>("[data-validation-label]")];
    const errors = Object.fromEntries(fields.map((field) => [field.id, validateField(field)]));
    setFieldErrors(errors);
    setError("");
    const firstInvalid = fields.find((field) => errors[field.id]);
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const formData = new FormData(form);
    const details = Object.fromEntries(formData);
    if (JSON.stringify(readBag()) !== JSON.stringify(review.items)) {
      setError("Your bag changed. Refresh checkout to review your selection.");
      return;
    }
    setPlacing(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details, countryCode: deliveryCountryCode, items: review.items, isGift,
          promoCode: promoApplied ? demoPromoCode : null,
        }),
      });
      const result = await response.json();
      if (response.status === 400 && result.fields) {
        if (result.fields.includes("contactEmail") && accountEmail) {
          setError("Enter your email address to place this order.");
          router.refresh();
          return;
        }
        const missing = fields.filter((field) => result.fields.includes(field.name));
        setFieldErrors(Object.fromEntries(missing.map((field) => [field.id, `${field.dataset.validationLabel} is required.`])));
        missing[0]?.focus();
        return;
      }
      if (!response.ok) {
        setError(result.error || "Could not place your order. Please try again.");
        return;
      }
      setPayment({ clientSecret: result.clientSecret, confirmationUrl: result.confirmationUrl });
    } catch {
      setError("Could not place your order. Please try again.");
    } finally {
      setPlacing(false);
    }
  }

  function applyPromo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    if (typeof code !== "string" || !isDemoPromoCode(code)) {
      setPromoError(true);
      return;
    }
    saveBagPromo(demoPromoCode);
    setPromoApplied(true);
    setPromoError(false);
  }

  function removePromo() {
    saveBagPromo(null);
    setPromoApplied(false);
    setPromoError(false);
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,46fr)_minmax(0,30fr)] lg:gap-16 xl:gap-24">
      <div>
        {children}
        <form className="mt-8 lg:mt-12" method="post" noValidate onSubmit={placeOrder} onBlur={(event) => {
          const field = event.target;
          if (field instanceof HTMLInputElement && field.dataset.validationLabel) {
            const message = validateField(field);
            setFieldErrors((previous) => ({ ...previous, [field.id]: message }));
          }
        }}>
          <section id="checkout-details" className="scroll-mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-serif text-[1.75rem] leading-tight">1. Contact</h2>
              {!accountEmail && (
                <p className="text-xs">
                  Already have an account?{" "}
                  <Link href="/sign-in?returnTo=/checkout" className="underline underline-offset-2">Sign in</Link>
                </p>
              )}
            </div>
            {accountEmail ? (
              <>
                <p className="mt-4 text-[0.625rem] uppercase">Email address</p>
                <p className="mt-2 break-all border border-stone-400 bg-white/40 px-3.5 py-3 text-sm">{accountEmail}</p>
              </>
            ) : (
              <div className="mt-4">
                <label htmlFor="contactEmail" className="block text-[0.625rem] uppercase">Email address</label>
                <input {...validationAttributes("contactEmail", "Email address")} name="contactEmail"
                  type="email" autoComplete="email" required className={fieldClass} />
                {renderFieldError("contactEmail")}
              </div>
            )}
          </section>
          <h2 className="mt-9 font-serif text-[1.75rem] leading-tight">2. Shipping address</h2>
          <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-4">
            {deliveryFields.map(({ name, label, autoComplete }) => (
              <div key={name} className={name === "streetAddress" ? "sm:col-span-4" : name === "postcode" ? undefined : "sm:col-span-2"}>
                <label htmlFor={name} className="block text-[0.625rem] uppercase">{label}</label>
                <input {...validationAttributes(name, label)} name={name} autoComplete={autoComplete} defaultValue={shipping?.[name] ?? ""} required
                  pattern={name === "postcode" ? "[0-9]{3} ?[0-9]{2}" : undefined}
                  title={name === "postcode" ? "Enter a five-digit Swedish postcode." : undefined}
                  className={fieldClass} />
                {renderFieldError(name)}
              </div>
            ))}
            <div>
              <p className="text-[0.625rem] uppercase">Country / region</p>
              <p className="mt-2 border border-stone-400 bg-white/40 px-3.5 py-3 text-sm">Sweden</p>
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="phoneNumber" className="block text-[0.625rem] uppercase">Phone number <span className="normal-case text-stone-600">(optional)</span></label>
              <input {...validationAttributes("phoneNumber", "Phone number")} name="phoneNumber" type="tel" autoComplete="tel" defaultValue={shipping?.phoneNumber}
                className={fieldClass} />
              {renderFieldError("phoneNumber")}
            </div>
          </div>
          <section id="checkout-delivery" className="mt-9 scroll-mt-6">
            <h2 className="font-serif text-[1.75rem] leading-tight">3. Delivery method</h2>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-stone-400 bg-[#ebe9e1] px-4 py-4 text-xs sm:min-h-14">
              <span>Standard delivery · 2–4 business days</span>
              <span>Complimentary</span>
            </div>
          </section>
          {isGift && (
            <div className="mt-5">
              <label htmlFor="giftNote" className="block text-[0.625rem] uppercase">
                Personal note <span className="normal-case text-stone-600">(optional)</span>
              </label>
              <textarea id="giftNote" name="giftNote" rows={3} maxLength={giftNoteLimit} className={fieldClass} />
            </div>
          )}
          <fieldset id="checkout-payment" className="mt-9 scroll-mt-6" aria-describedby="demo-payment-note">
            <legend className="font-serif text-[1.75rem] leading-tight">4. Payment</legend>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="paymentMethod" value="card" checked={paymentMethod === "card"}
                  onChange={() => setPaymentMethod("card")} className="accent-ink" />
                Credit or debit card
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="paymentMethod" value="paypal" checked={paymentMethod === "paypal"}
                  onChange={() => setPaymentMethod("paypal")} className="accent-ink" />
                PayPal
              </label>
            </div>
            <p id="demo-payment-note" className="mt-4 text-xs text-stone-600">
              {paymentMethod === "card" ? "Use test card details. Payment is simulated." : "PayPal payment is simulated."}
            </p>
            {paymentMethod === "card" && (
              <>
                <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  <label className="block text-[0.625rem] uppercase">
                    Card number
                    <input {...validationAttributes("checkout-card-number", "Card number")} data-card-detail required inputMode="numeric" autoComplete="off" maxLength={23}
                      placeholder="Card number" pattern="(?:[0-9] ?){12,18}[0-9]"
                      title="Enter 13 to 19 digits, with optional spaces."
                      className={fieldClass} />
                    {renderFieldError("checkout-card-number")}
                  </label>
                  <label className="block text-[0.625rem] uppercase">
                    Expiry date
                    <input {...validationAttributes("checkout-expiry", "Expiry date")} data-card-detail required inputMode="numeric" autoComplete="off" maxLength={7}
                      placeholder="MM / YY" pattern="(?:0[1-9]|1[0-2]) ?/ ?[0-9]{2}"
                      title="Enter the expiry date as MM/YY."
                      className={fieldClass} />
                    {renderFieldError("checkout-expiry")}
                  </label>
                  <label className="block text-[0.625rem] uppercase">
                    Security code
                    <input {...validationAttributes("checkout-cvc", "Security code")} data-card-detail required inputMode="numeric" autoComplete="off" maxLength={4}
                      placeholder="CVC" pattern="[0-9]{3,4}"
                      title="Enter 3 or 4 digits."
                      className={fieldClass} />
                    {renderFieldError("checkout-cvc")}
                  </label>
                </div>
                <label className="mt-5 flex w-fit cursor-pointer items-center gap-2 text-xs">
                  <input type="checkbox" className="accent-ink" checked={billingSameAsShipping}
                    onChange={(event) => setBillingSameAsShipping(event.target.checked)} />
                  Billing address is the same as shipping address
                </label>
                {!billingSameAsShipping && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-[0.625rem] uppercase sm:col-span-2">
                      Billing street address
                      <input {...validationAttributes("billing-street", "Billing street address")} autoComplete="billing street-address"
                        required className={fieldClass} />
                      {renderFieldError("billing-street")}
                    </label>
                    <label className="text-[0.625rem] uppercase">
                      Billing city
                      <input {...validationAttributes("billing-city", "Billing city")} autoComplete="billing address-level2"
                        required className={fieldClass} />
                      {renderFieldError("billing-city")}
                    </label>
                    <label className="text-[0.625rem] uppercase">
                      Billing postcode
                      <input {...validationAttributes("billing-postcode", "Billing postcode")} autoComplete="billing postal-code"
                        required pattern="[0-9]{3} ?[0-9]{2}" title="Enter a five-digit Swedish postcode." className={fieldClass} />
                      {renderFieldError("billing-postcode")}
                    </label>
                  </div>
                )}
              </>
            )}
          </fieldset>
          {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={placing || hasShortage || !quote?.lines.length}
            className="mt-8 w-full cursor-pointer bg-[#191f20] px-4 py-[18px] text-[0.6875rem] uppercase text-white disabled:cursor-default disabled:opacity-50">
            {placing ? "Placing order…" : "Place order"}
            {!placing && pieceCount > 0 && <span> — {total} <span aria-hidden="true">→</span></span>}
          </button>
          <fieldset disabled={placing || Boolean(payment)}>
            <section id="checkout-details" className="scroll-mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-serif text-[1.75rem] leading-tight">1. Contact</h2>
                {!accountEmail && (
                  <p className="text-xs">
                    Already have an account?{" "}
                    <Link href="/sign-in?returnTo=/checkout" className="underline underline-offset-2">Sign in</Link>
                  </p>
                )}
              </div>
              {accountEmail ? (
                <>
                  <p className="mt-4 text-[0.625rem] uppercase">Email address</p>
                  <p className="mt-2 break-all border border-stone-400 bg-white/40 px-3.5 py-3 text-sm">{accountEmail}</p>
                </>
              ) : (
                <div className="mt-4">
                  <label htmlFor="contactEmail" className="block text-[0.625rem] uppercase">Email address</label>
                  <input {...validationAttributes("contactEmail", "Email address")} name="contactEmail"
                    type="email" autoComplete="email" required className={fieldClass} />
                  {renderFieldError("contactEmail")}
                </div>
              )}
            </section>
            <h2 className="mt-9 font-serif text-[1.75rem] leading-tight">2. Shipping address</h2>
            <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-4">
              {deliveryFields.map(({ name, label, autoComplete }) => (
                <div key={name} className={name === "streetAddress" ? "sm:col-span-4" : name === "postcode" ? undefined : "sm:col-span-2"}>
                  <label htmlFor={name} className="block text-[0.625rem] uppercase">{label}</label>
                  <input {...validationAttributes(name, label)} name={name} autoComplete={autoComplete} required
                    pattern={name === "postcode" ? "[0-9]{3} ?[0-9]{2}" : undefined}
                    title={name === "postcode" ? "Enter a five-digit Swedish postcode." : undefined}
                    className={fieldClass} />
                  {renderFieldError(name)}
                </div>
              ))}
              <div>
                <p className="text-[0.625rem] uppercase">Country / region</p>
                <p className="mt-2 border border-stone-400 bg-white/40 px-3.5 py-3 text-sm">Sweden</p>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="phoneNumber" className="block text-[0.625rem] uppercase">Phone number <span className="normal-case text-stone-600">(optional)</span></label>
                <input {...validationAttributes("phoneNumber", "Phone number")} name="phoneNumber" type="tel" autoComplete="tel"
                  className={fieldClass} />
                {renderFieldError("phoneNumber")}
              </div>
            </div>
            <section id="checkout-delivery" className="mt-9 scroll-mt-6">
              <h2 className="font-serif text-[1.75rem] leading-tight">3. Delivery method</h2>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-stone-400 bg-[#ebe9e1] px-4 py-4 text-xs sm:min-h-14">
                <span>Standard delivery · 2–4 business days</span>
                <span>Complimentary</span>
              </div>
            </section>
            {isGift && (
              <div className="mt-5">
                <label htmlFor="giftNote" className="block text-[0.625rem] uppercase">
                  Personal note <span className="normal-case text-stone-600">(optional)</span>
                </label>
                <textarea id="giftNote" name="giftNote" rows={3} maxLength={giftNoteLimit} className={fieldClass} />
              </div>
            )}
          </fieldset>
          <section id="checkout-payment" className="mt-9 scroll-mt-6">
            <h2 className="font-serif text-[1.75rem] leading-tight">4. Payment</h2>
            {payment ? (
              <>
                <EmbeddedPayment clientSecret={payment.clientSecret} />
                <Link href={payment.confirmationUrl} className="mt-4 inline-block text-xs underline underline-offset-2">View order status</Link>
              </>
            ) : (
              <>
                <p className="mt-4 text-xs text-stone-600">Use a Stripe test card to pay.</p>
                {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
                <button type="submit" disabled={placing || hasShortage || !quote?.lines.length}
                  className="mt-8 w-full cursor-pointer bg-[#191f20] px-4 py-[18px] text-[0.6875rem] uppercase text-white disabled:cursor-default disabled:opacity-50">
                  {placing ? "Opening payment…" : "Continue to payment"}
                  {!placing && pieceCount > 0 && <span> — {total} <span aria-hidden="true">→</span></span>}
                </button>
              </>
            )}
          </section>
          <p className="mt-4 text-[0.6875rem] text-stone-600">
            By placing your order, you agree to our Terms &amp; Conditions and Privacy Policy.
          </p>
        </form>
      </div>
      <section className="bg-[#ebe9e1] px-6 pb-10 pt-9 sm:px-8" aria-labelledby="checkout-selection">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="checkout-selection" className="font-serif text-[2rem] leading-tight">Your selection</h2>
          {pieceCount > 0 && <p className="text-xs">{pieceCount} {pieceCount === 1 ? "piece" : "pieces"}</p>}
        </div>
        {hasShortage && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Stock has changed. <Link href="/bag" className="underline underline-offset-2">Return to bag</Link> to update your selection.
          </p>
        )}
        {!quote && !error && <p className="mt-5 text-sm" role="status">Loading your bag…</p>}
        {quote?.lines.length === 0 && (
          <p className="mt-5 text-sm">Your bag is empty. <Link className="underline" href="/collection">Browse the collection</Link></p>
        )}
        {quote && quote.lines.length > 0 && (
          <>
            <ul className="mb-8 mt-6 space-y-7 lg:space-y-9">
              {quote.lines.map((line) => (
                <li key={line.productSizeId} className="flex items-start gap-5">
                  <Image src={line.photoPath} alt="" width={104} height={140} className="aspect-[104/140] w-20 object-cover sm:w-[104px]" />
                  <div className="pt-3 sm:pt-4">
                    <h3 className="font-serif text-xl">{line.name}</h3>
                    <p className="mt-2.5 text-[0.6875rem] text-stone-600">{line.color} / Size {line.size} · Qty {line.quantity}</p>
                    {line.quantity > line.stock && (
                      <p className="mt-2 text-xs text-red-700">{bagStockMessage(line)}</p>
                    )}
                    <p className="mt-4 text-sm sm:mt-7">{sek.format(line.unitPriceOre / 100)} each</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-6 border-t border-stone-300 pt-7 text-sm">
              <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{sek.format(subtotalOre / 100)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Delivery</dt><dd>Complimentary</dd></div>
              {promoApplied && (
                <div className="flex justify-between gap-4">
                  <dt className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    Discount ({demoPromoCode})
                    <button type="button" className="cursor-pointer text-xs underline underline-offset-2"
                      disabled={placing || Boolean(payment)} aria-label={`Remove promotional code ${demoPromoCode}`} onClick={removePromo}>
                      Remove
                    </button>
                  </dt>
                  <dd>{sek.format(-discountOre / 100)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-4 border-t border-stone-300 pt-6 text-lg">
                <dt>Total</dt><dd className="text-2xl tabular-nums">{total}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[0.6875rem] text-stone-600">Including all taxes</p>
            <details className="group mt-5 border-b border-stone-300 pb-4 text-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                Have a promotional code?
                <span aria-hidden="true" className="text-base leading-none group-open:hidden">+</span>
                <span aria-hidden="true" className="hidden text-base leading-none group-open:inline">−</span>
              </summary>
              <form className="mt-4" onSubmit={applyPromo}>
                <label htmlFor="checkout-promo-code" className="sr-only">Promotional code</label>
                <div className="flex gap-2">
                  <input id="checkout-promo-code" name="code" placeholder="Enter code" disabled={placing || Boolean(payment)}
                    aria-invalid={promoError} aria-describedby={promoError ? "checkout-promo-error" : undefined}
                    onBlur={(event) => {
                      const code = event.currentTarget.value.trim();
                      setPromoError(Boolean(code) && !isDemoPromoCode(code));
                    }}
                    className="min-w-0 flex-1 border border-stone-400 bg-white px-3 py-2.5" />
                  <button type="submit" disabled={placing || Boolean(payment)} className="cursor-pointer bg-[#191f20] px-4 py-2.5 text-white">Apply</button>
                </div>
                {promoError && <p id="checkout-promo-error" role="alert" className="mt-2 text-red-700">That promotional code is invalid.</p>}
              </form>
            </details>
            <div className="mt-10 sm:mt-12">
              <h3 className="text-[0.625rem] uppercase">The Maison Promise</h3>
              <p className="mt-4 text-sm leading-tight text-stone-600">
                Signature packaging. Complimentary delivery.<br />
                Thoughtful returns within 30 days.
              </p>
              <p className="mt-10 text-xs">Need assistance? Contact us ↗</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
