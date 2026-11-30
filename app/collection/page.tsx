import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { sql } from "@/lib/db";
import CollectionBrowse, { type CollectionProduct } from "./CollectionBrowse";

export default function CollectionPage() {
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
        <CollectionResults />
      </Suspense>
    </main>
  );
}

async function CollectionResults() {
  await connection();
  const products = await sql<CollectionProduct[]>`
    select slug, name, category, color, photo_paths, price_ore
    from products
    order by collection_position
  `;

  return <CollectionBrowse products={products} />;
}
