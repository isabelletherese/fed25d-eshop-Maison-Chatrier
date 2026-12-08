import "server-only";
import { algoliasearch } from "algoliasearch";
import { sql } from "@/lib/db";

type AffectedSize = { productId: string; productSizeId: string };
type ProductStock = {
  objectID: string;
  stock_by_size: { size: string; stock: number }[];
};

export async function syncPaidStock(orderId: string, sizes: AffectedSize[]) {
  if (sizes.length === 0) return;

  const testPort = process.env.NODE_ENV === "development" && process.env.STOCK_SYNC_TEST_PORT;
  if (testPort) {
    const response = await fetch(`http://127.0.0.1:${Number(testPort)}/paid-stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, sizes }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error("Stock sync rejected.");
    return;
  }

  const { ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY, ALGOLIA_INDEX_NAME: indexName } = process.env;
  if (!ALGOLIA_APP_ID || !ALGOLIA_WRITE_API_KEY || !indexName) {
    throw new Error("Algolia stock sync is not configured.");
  }
  const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY, {
    timeouts: { connect: 1000, read: 2000, write: 2000 },
  });
  const productIds = [...new Set(sizes.map(({ productId }) => productId))];

  await sql.begin(async (transaction) => {
    // Take the stock snapshot under the same lock as the full index rebuild.
    await transaction`select pg_advisory_xact_lock(hashtext(${indexName}))`;
    const products = await transaction<ProductStock[]>`
      select product_id as "objectID",
        json_agg(json_build_object('size', size, 'stock', stock) order by size) as stock_by_size
      from product_sizes
      where product_id in ${transaction(productIds)}
      group by product_id
    `;
    if (products.length === 0) return;

    await client.partialUpdateObjects({
      indexName,
      objects: products,
      createIfNotExists: false,
      waitForTasks: true,
      maxRetries: 16,
    });
  });
}
