import Image from "next/image";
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
    <main className="mx-auto w-full max-w-screen-2xl flex-1 px-5 pb-20 pt-8 sm:px-12 lg:pb-[140px]">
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
      <section aria-labelledby="maison-wardrobe" className="mt-20 grid bg-[#ebe9e1] md:grid-cols-2">
        <div className="flex flex-col items-start px-6 py-10 lg:px-14 lg:pb-[76px] lg:pt-14">
          <p className="text-[0.65rem] uppercase">The Maison wardrobe</p>
          <h2 id="maison-wardrobe" className="mt-7 font-serif text-4xl leading-snug lg:mt-9 lg:text-5xl">
            Fewer pieces.<br />
            Infinite possibilities.
          </h2>
          <p className="mt-3 text-sm leading-tight text-stone-600">
            Considered proportions, enduring materials.<br />
            Discover the point of view behind the collection.
          </p>
          <Link href="/our-story" className="mt-10 inline-flex items-center gap-2 text-[0.65rem] uppercase hover:underline lg:mt-auto lg:pt-10">
            Explore our story <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <Image
          src="/catalog/maison-wardrobe.jpg"
          alt="A woman in a black coat walking beside a sunlit stone wall"
          width={672}
          height={460}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="h-full w-full object-cover"
        />
      </section>
    </main>
  );
}
