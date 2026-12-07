import "server-only";
import { algoliasearch } from "algoliasearch";
import { z } from "zod";

export const collectionInput = z.object({
  q: z.string().trim().max(512).default(""),
  category: z.enum(["", "outerwear", "tops", "trousers"]).default(""),
  sort: z.enum(["", "price-asc", "price-desc", "name-asc", "name-desc"]).default(""),
  page: z.coerce.number().int().min(1).default(1),
});

export type CollectionProduct = {
  objectID: string;
  slug: string;
  name: string;
  color: string;
  photo_paths: string[];
  price_ore: number;
};

export type CollectionPage = {
  products: CollectionProduct[];
  page: number;
  totalPages: number;
};

export async function searchCollection(input: z.infer<typeof collectionInput>): Promise<CollectionPage> {
  const { ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY, ALGOLIA_INDEX_NAME } = process.env;
  if (!ALGOLIA_APP_ID || !ALGOLIA_SEARCH_API_KEY || !ALGOLIA_INDEX_NAME) {
    throw new Error("Collection search is not configured.");
  }

  const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY, {
    timeouts: { connect: 1000, read: 2000, write: 2000 },
  });
  const indexName = input.sort
    ? `${ALGOLIA_INDEX_NAME}_${input.sort.replace("-", "_")}`
    : ALGOLIA_INDEX_NAME;
  const attributesToRetrieve = ["slug", "name", "color", "photo_paths", "price_ore"];

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Collection search timed out.")), 3000);
    });
    const result = await Promise.race([
      client.searchSingleIndex<CollectionProduct>({
        indexName,
        searchParams: {
          query: input.q,
          page: input.page - 1,
          hitsPerPage: 4,
          attributesToRetrieve,
          attributesToHighlight: [],
          facetFilters: input.category ? [`category:${input.category}`] : [],
        },
      }),
      timeout,
    ]);
    return {
      products: result.hits.map(({ objectID, slug, name, color, photo_paths, price_ore }) => ({
        objectID, slug, name, color, photo_paths, price_ore,
      })),
      page: input.page,
      totalPages: result.nbPages ?? 0,
    };
  } finally {
    clearTimeout(timer);
  }
}
