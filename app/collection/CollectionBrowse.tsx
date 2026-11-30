"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type CollectionProduct = {
  slug: string;
  name: string;
  category: string;
  color: string;
  photo_paths: string[];
  price_ore: number;
};

const priceInSek = new Intl.NumberFormat("en-SE", {
  style: "currency",
  currency: "SEK",
});
const nameOrder = new Intl.Collator("en", { sensitivity: "base" });
const controlClass = "h-10 w-full min-w-0 border border-stone-300 bg-transparent px-3";

export default function CollectionBrowse({
  products,
}: {
  products: CollectionProduct[];
}) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const lastWrittenSearch = useRef<string>(null);

  useEffect(() => {
    const observedSearch = searchParams.toString();
    const browserSearch = new URLSearchParams(window.location.search).toString();
    if (observedSearch !== browserSearch || observedSearch === lastWrittenSearch.current) return;

    lastWrittenSearch.current = null;
    // Browser navigation can change the URL independently of the controls.
    setFilters(readFilters(searchParams));
  }, [searchParams]);
  const search = filters.q.trim().toLowerCase();
  const matches = products.filter((product) =>
    (!filters.category || product.category === filters.category) &&
    product.name.toLowerCase().includes(search)
  );

  if (filters.sort === "price-asc") {
    matches.sort((first, second) => first.price_ore - second.price_ore);
  }
  if (filters.sort === "price-desc") {
    matches.sort((first, second) => second.price_ore - first.price_ore);
  }
  if (filters.sort === "name-asc") {
    matches.sort((first, second) => nameOrder.compare(first.name, second.name));
  }
  if (filters.sort === "name-desc") {
    matches.sort((first, second) => nameOrder.compare(second.name, first.name));
  }

  function updateFilter(name: keyof typeof filters, value: string) {
    setFilters((current) => ({ ...current, [name]: value }));
    const url = new URL(window.location.href);
    if (value) {
      url.searchParams.set(name, value);
    } else {
      url.searchParams.delete(name);
    }
    lastWrittenSearch.current = url.searchParams.toString();
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="grid gap-3 border-y border-stone-300 py-4 text-sm sm:grid-cols-3 sm:items-end">
        <label className="grid gap-1">
          Category
          <select name="category" value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className={controlClass}>
            <option value="">All pieces</option>
            <option value="outerwear">Outerwear</option>
            <option value="tops">Tops</option>
            <option value="trousers">Trousers</option>
          </select>
        </label>
        <label className="grid gap-1">
          Search by name
          <input name="q" type="search" value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} className={controlClass} />
        </label>
        <label className="grid gap-1">
          Sort by
          <select name="sort" value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)} className={controlClass}>
            <option value="">Featured</option>
            <option value="price-asc">Price low to high</option>
            <option value="price-desc">Price high to low</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
        </label>
      </div>
      {matches.length === 0 ? (
        <p className="py-12 text-center">No garments match your search.</p>
      ) : (
        <ul aria-label="Garments" className="grid grid-cols-2 gap-x-4 gap-y-8 pt-6 lg:grid-cols-4">
          {matches.map((product) => (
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

function readFilters(params: Pick<URLSearchParams, "get">) {
  return {
    category: params.get("category") ?? "",
    q: params.get("q") ?? "",
    sort: params.get("sort") ?? "",
  };
}
