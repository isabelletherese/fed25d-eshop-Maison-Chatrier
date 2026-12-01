import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import AddToBagForm from "./AddToBagForm";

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
    select id, name, color, fit_description, photo_paths, price_ore
    from products
    where slug = ${slug}
  `;
  if (!product) notFound();

  const availability = await sql<{ id: string; size: string; stock: number }[]>`
    select id, size, stock
    from product_sizes
    where product_id = ${product.id}
  `;
  const price = priceInSek.format(product.price_ore / 100);
  const swatch = swatches[product.color];
  const isAvailable = availability.some((option) => option.stock > 0);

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
        <div className="grid w-full max-w-[650px] self-start gap-3 md:w-[min(100%,45vw)]">
          {product.photo_paths.map((photo, index) => (
            <Image
              key={`${photo}-${index}`}
              src={photo}
              alt={index === 0 ? product.name : `${product.name}, view ${index + 1}`}
              width={318}
              height={424}
              sizes="(min-width: 1445px) 650px, (min-width: 768px) 45vw, (min-width: 690px) 650px, calc(100vw - 2.5rem)"
              className="aspect-[3/4] w-full bg-stone-200 object-cover"
            />
          ))}
        </div>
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
                  const soldOut = !option || option.stock === 0;

                  return (
                    <label key={size} className="relative">
                      <input
                        className="peer sr-only"
                        type="radio"
                        name="productSizeId"
                        value={option?.id}
                        disabled={soldOut}
                        required={!soldOut}
                      />
                      <span className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 border border-stone-300 px-1 text-xs peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-not-allowed peer-disabled:text-stone-500">
                        <span>{size}</span>
                        {soldOut && <span className="text-[0.65rem]">Sold out</span>}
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
              ["Details & composition", "Composition details are currently unavailable."],
              ["Delivery & returns", "Complimentary delivery. Returns within 30 days."],
              ["Care & craftsmanship", "Care and craftsmanship details are currently unavailable."],
            ].map(([title, description]) => (
              <details key={title} open className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
                  {title}
                  <span aria-hidden="true">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="mt-2 text-stone-600">{description}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
