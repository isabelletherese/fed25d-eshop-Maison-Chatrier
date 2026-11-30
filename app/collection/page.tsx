import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { sql } from "@/lib/db";

type Product = {
  slug: string;
  name: string;
  color: string;
  photo_paths: string[];
  price_ore: number;
};

type CollectionProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const priceInSek = new Intl.NumberFormat("en-SE", {
  style: "currency",
  currency: "SEK",
});

export default function CollectionPage({ searchParams }: CollectionProps) {
  return (
    <main className="mx-auto w-full max-w-screen-2xl flex-1 px-5 pb-20 pt-8 sm:px-12">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-600">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Collection</span>
      </nav>
      <div className="pb-9 pt-12 sm:pb-12">
        <h1 className="font-serif text-5xl sm:text-7xl">The winter edit</h1>
        <p className="mt-3 text-sm">Sculptural layers. Tactile essentials. A quieter kind of statement.</p>
      </div>
      <Suspense fallback={<p role="status">Loading the collection…</p>}>
        <CollectionResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CollectionResults({ searchParams }: CollectionProps) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  const query = typeof params.q === "string" ? params.q : "";
  const sort = typeof params.sort === "string" ? params.sort : "";

  const products = await sql<Product[]>`
    select slug, name, color, photo_paths, price_ore
    from products
    where (${category} = '' or category = ${category})
      and strpos(lower(name), lower(${query.trim()})) > 0
    order by
      case when ${sort} = 'price-asc' then price_ore end asc,
      case when ${sort} = 'price-desc' then price_ore end desc,
      collection_position
  `;

  return (
    <>
      <form action="/collection" method="get" className="grid gap-3 border-y border-stone-300 py-4 text-sm sm:grid-cols-2 lg:grid-cols-[1fr_2fr_1fr_auto] lg:items-end">
        <label className="grid gap-1">
          Category
          <select name="category" defaultValue={category} className="min-w-0 border border-stone-300 bg-transparent px-3 py-2">
            <option value="">All pieces</option>
            <option value="outerwear">Outerwear</option>
            <option value="tops">Tops</option>
            <option value="trousers">Trousers</option>
          </select>
        </label>
        <label className="grid gap-1">
          Search by name
          <input name="q" type="search" defaultValue={query} className="min-w-0 border border-stone-300 bg-transparent px-3 py-2" />
        </label>
        <label className="grid gap-1">
          Sort by
          <select name="sort" defaultValue={sort} className="min-w-0 border border-stone-300 bg-transparent px-3 py-2">
            <option value="">Featured</option>
            <option value="price-asc">Price low to high</option>
            <option value="price-desc">Price high to low</option>
          </select>
        </label>
        <button type="submit" className="bg-ink px-5 py-2.5 text-white hover:bg-stone-700">
          Apply
        </button>
      </form>
      {products.length === 0 ? (
        <p className="py-12 text-center">No garments match your search.</p>
      ) : (
        <ul aria-label="Garments" className="grid grid-cols-2 gap-x-4 gap-y-8 pt-6 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.slug}>
              <Image
                src={product.photo_paths[0]}
                alt={product.name}
                width={318}
                height={424}
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="aspect-[3/4] w-full bg-stone-200 object-cover"
              />
              <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
                <h2>{product.name}</h2>
                <span>{priceInSek.format(product.price_ore / 100)}</span>
              </div>
              <p className="mt-1 text-xs text-stone-600">{product.color}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
