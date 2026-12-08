import Link from "next/link";
import { collectionInput, searchCollection } from "@/lib/collection-search";
import CollectionBrowse from "./CollectionBrowse";
import CollectionResults from "./CollectionResults";
import CollectionSearchForm from "./CollectionSearchForm";
import { connection } from "next/server";

// Include the form and results in the document before sending it.
export const instant = false;

export default async function CollectionPage({
  searchParams,
}: PageProps<"/collection">) {
  const raw = await searchParams;
  const filters = {
    q: typeof raw.q === "string" ? raw.q : "",
    category: typeof raw.category === "string" ? raw.category : "",
    sort: typeof raw.sort === "string" ? raw.sort : "",
    page: typeof raw.page === "string" ? raw.page : "1",
  };
  const input = collectionInput.safeParse(filters);
  await connection();
  const results =
    input.success ? await searchCollection(input.data).catch(() => null) : null;

  const query = new URLSearchParams(filters).toString();

  return (
    <main className="mx-auto w-full max-w-screen-2xl flex-1 px-5 pb-20 pt-8 sm:px-12">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-600">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Collection</span>
      </nav>
      <div className="pb-9 pt-12 sm:pb-12">
        <h1 className="font-serif text-5xl sm:text-7xl">The winter edit</h1>
        <p className="mt-3 text-sm">
          Sculptural layers. Tactile essentials. A quieter kind of statement.
        </p>
      </div>
      <CollectionBrowse
        key={query}
        initialQuery={query}
        form={<CollectionSearchForm {...filters} />}>
        <CollectionResults results={results} query={query} />
      </CollectionBrowse>
    </main>
  );
}
