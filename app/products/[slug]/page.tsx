import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import { readProductAvailability } from "@/lib/product-stock";
import AddToBagForm from "./AddToBagForm";
import ProductGallery from "./ProductGallery";

const sizes = ["XS", "S", "M", "L"];
const priceInSek = new Intl.NumberFormat("en-SE", { style: "currency", currency: "SEK" });
const swatches: Record<string, string> = {
  Black: "#171717",
  Ivory: "#f4eddc",
  Charcoal: "#424244",
};

type ProductParams = { params: Promise<{ slug: string }> };
type Product = {
  id: string;
  name: string;
  color: string;
  fit_description: string;
  details_composition: string | null;
  care_craftsmanship: string | null;
  photo_paths: string[];
  price_ore: number;
};

export default function ProductPage({ params }: ProductParams) {
  return (
    <main className="mx-auto w-full max-w-screen-2xl flex-1 px-5 pb-20 pt-6 sm:px-12">
      <Suspense fallback={<p role="status">Loading garment…</p>}>
        <ProductDetails params={params} />
      </Suspense>
    </main>
  );
}

async function ProductDetails({ params }: ProductParams) {
  const { slug } = await params;
  const [product] = await sql<Product[]>`
    select id, name, color, fit_description, details_composition, care_craftsmanship,
           photo_paths, price_ore
    from products
    where slug = ${slug}
  `;
  if (!product) notFound();

  const availability = await readProductAvailability(product.id);
  const price = priceInSek.format(product.price_ore / 100);
  const swatch = swatches[product.color];
  const isAvailable = availability.some((option) => option.available > 0);
  const composition = product.details_composition?.trim() || "Composition details are currently unavailable.";
  const care = product.care_craftsmanship?.trim() || "Care and craftsmanship details are currently unavailable.";

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-stone-600">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/collection" className="hover:underline">Collection</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="grid gap-8 md:grid-cols-[1.18fr_1fr] md:gap-12 lg:gap-24">
        <ProductGallery key={product.id} name={product.name} photos={product.photo_paths} />
        <div className="md:pt-8">
          <h1 className="font-serif text-4xl leading-none sm:text-5xl lg:text-6xl">{product.name}</h1>
          <p className="mt-3 text-lg">{price}</p>
          <p className="mt-8 max-w-sm text-sm leading-relaxed text-stone-700">{product.fit_description}</p>

          <p className="mt-8 text-xs uppercase tracking-wide">
            Color <span>{product.color}</span>
          </p>
          {swatch && (
            <div aria-hidden="true" className="mt-2 w-fit border-b border-ink pb-1">
              <div className="size-6 border border-stone-300" style={{ backgroundColor: swatch }} />
            </div>
          )}

          <AddToBagForm>
            <fieldset>
              <legend className="mb-3 text-xs uppercase tracking-wide">Select size</legend>
              <div className="grid grid-cols-4 gap-3">
                {sizes.map((size) => {
                  const option = availability.find((entry) => entry.size === size);
                  const unavailable = !option || option.available === 0;
                  const status = unavailable
                    ? option && option.stock > 0 ? "Temporarily unavailable" : "Sold out"
                    : null;

                  return (
                    <label key={size} className="relative">
                      <input
                        className="peer sr-only"
                        type="radio"
                        name="productSizeId"
                        value={option?.id}
                        disabled={unavailable}
                        required={!unavailable}
                      />
                      <span className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 border border-stone-300 px-1 text-xs peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-not-allowed peer-disabled:text-stone-500">
                        <span>{size}</span>
                        {status && <span className="text-center text-[0.65rem]">{status}</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <button
              type="submit"
              disabled={!isAvailable}
              className="mt-4 min-h-12 w-full bg-ink px-4 py-3 text-xs uppercase tracking-wide text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add to bag — {price}
            </button>
          </AddToBagForm>
          {isAvailable && (
            <p className="mt-4 text-xs text-stone-600">Available now · Dispatches in 1–2 business days</p>
          )}

          <div className="mt-8 divide-y divide-stone-300 border-t border-stone-300 text-xs">
            {[
              ["Details & composition", composition],
              ["Delivery & returns", "Complimentary delivery. Returns within 30 days.", "/delivery-and-returns", "Read our delivery and returns terms"],
              ["Care & craftsmanship", care, "/care-guide", "Read our care guide"],
            ].map(([title, description, href, linkText]) => (
              <details key={title} open className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
                  {title}
                  <span aria-hidden="true">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="mt-2 text-stone-600">{description}</p>
                {href && (
                  <Link href={href} className="mt-2 inline-block underline underline-offset-2">
                    {linkText}
                  </Link>
                )}
              </details>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
