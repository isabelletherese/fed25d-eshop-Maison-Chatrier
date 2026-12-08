import type { CollectionPage } from "@/lib/collection-search";
import GarmentCard from "./GarmentCard";

export default function CollectionResults({
  results,
  query,
}: {
  results: CollectionPage | null | undefined;
  query: string;
}) {
  function pageHref(page: number) {
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    return `/collection?${params}`;
  }

  return (
    <>
      {results === undefined ? (
        <p role="status" className="py-12 text-center">Loading the collection…</p>
      ) : results === null ? (
        <div className="py-12 text-center">
          <p role="alert">Collection search is unavailable.</p>
          <a href={`/collection?${query}`} data-collection-retry className="mt-2 inline-block underline">
            Try again
          </a>
        </div>
      ) : results.products.length === 0 ? (
        <p className="py-12 text-center">No garments match your search.</p>
      ) : (
        <ul aria-label="Garments" className="grid grid-cols-2 gap-x-4 gap-y-8 pt-6 lg:grid-cols-4">
          {results.products.map((product) => (
            <GarmentCard
              key={product.slug}
              href={`/products/${product.slug}`}
              imageSrc={product.photo_paths[0]}
              name={product.name}
              color={product.color}
              priceOre={product.price_ore}
            />
          ))}
        </ul>
      )}
      {results && results.totalPages > 0 && (
        <nav aria-label="Collection pages" className="flex items-center justify-end gap-4 py-8 text-sm">
          {results.page > 1 && (
            <a href={pageHref(results.page - 1)} data-collection-page aria-label="Previous page" className="cursor-pointer">
              &lt;
            </a>
          )}
          <span>{`Page ${results.page} of ${results.totalPages}`}</span>
          {results.page < results.totalPages && (
            <a href={pageHref(results.page + 1)} data-collection-page aria-label="Next page" className="cursor-pointer">
              &gt;
            </a>
          )}
        </nav>
      )}
    </>
  );
}
