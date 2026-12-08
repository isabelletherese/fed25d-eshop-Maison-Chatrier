import { register } from "node:module";
import { algoliasearch } from "algoliasearch";

const replicas = {
  price_asc: "asc(price_ore)",
  price_desc: "desc(price_ore)",
  name_asc: "asc(name_position)",
  name_desc: "desc(name_position)",
};
const searchSettings = {
  searchableAttributes: ["name"],
  attributesForFaceting: ["filterOnly(category)"],
  customRanking: ["asc(collection_position)"],
};

async function applySettings(
  client: ReturnType<typeof algoliasearch>,
  indexName: string,
  indexSettings: typeof searchSettings & { ranking?: string[]; replicas?: string[] },
) {
  const current = await client.getSettings({ indexName }).catch((error: unknown) => {
    if (error instanceof Error && "status" in error && (error.status === 403 || error.status === 404)) return null;
    throw error;
  });
  if (current && Object.entries(indexSettings).every(([key, value]) => {
    const saved = current[key as keyof typeof indexSettings];
    return JSON.stringify(saved) === JSON.stringify(value);
  })) return;

  const { taskID } = await client.setSettings({ indexName, indexSettings });
  await client.waitForTask({ indexName, taskID });
}

async function configureSortReplicas(client: ReturnType<typeof algoliasearch>, indexName: string) {
  await Promise.all(Object.entries(replicas).map(async ([suffix, ranking]) => {
    const replicaName = `${indexName}_${suffix}`;
    await applySettings(client, replicaName, { ...searchSettings, ranking: [ranking, "custom"] });
  }));
}

async function indexProducts() {
  const { ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY, ALGOLIA_INDEX_NAME } = process.env;
  const args = process.argv.slice(2);
  const settingsOnly = args.length === 1 && args[0] === "--settings-only";
  const slugs = settingsOnly ? [] : args;
  if (!ALGOLIA_APP_ID || !ALGOLIA_WRITE_API_KEY || !ALGOLIA_INDEX_NAME) {
    throw new Error("Algolia application ID, write key and index name are required.");
  }

  const indexName = ALGOLIA_INDEX_NAME;
  const isTestIndex = /^maison_chatrier_products_test_[a-z0-9]+$/.test(indexName);
  if (indexName !== "maison_chatrier_products_dev" && !isTestIndex) {
    throw new Error("Use maison_chatrier_products_dev or an isolated test index.");
  }
  const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY);
  if (settingsOnly) {
    await configureSortReplicas(client, indexName);
    console.log(`Configured search and sort settings in ${indexName}.`);
    return;
  }
  if (isTestIndex !== Boolean(slugs.length) || slugs.some((slug) => !slug.startsWith("test-"))) {
    throw new Error("Supply test product slugs only when indexing an isolated test index.");
  }

  // The standalone Node script is server-side. Resolve Next's server-only marker
  // the same way Next does for server modules.
  register("./server-only-loader.mjs", import.meta.url);
  const dbPath = "../lib/db.ts";
  const { sql }: typeof import("../lib/db") = await import(dbPath);

  try {
    await sql.begin(async (transaction) => {
      // Serialize rebuilds of the same index before taking the product snapshot.
      await transaction`select pg_advisory_xact_lock(hashtext(${indexName}))`;
      const products = await transaction<{
        objectID: string;
        slug: string;
        name: string;
        category: string;
        color: string;
        photo_paths: string[];
        fit_description: string;
        price_ore: number;
        collection_position: number;
        stock_by_size: { size: string; stock: number }[];
      }[]>`
        select p.id as "objectID", p.slug, p.name, p.category, p.color, p.photo_paths,
          p.fit_description, p.price_ore, p.collection_position,
          coalesce(json_agg(json_build_object('size', s.size, 'stock', s.stock) order by s.size)
            filter (where s.id is not null), '[]'::json) as stock_by_size
        from products p
        left join product_sizes s on s.product_id = p.id
        ${isTestIndex ? transaction`where p.slug in ${transaction(slugs)}` : transaction`where p.slug not like 'test-%'`}
        group by p.id
        order by p.collection_position
      `;

      const nameOrder = new Intl.Collator("en", { sensitivity: "base" });
      const records = [...products]
        .sort((first, second) => nameOrder.compare(first.name, second.name))
        .map((product, index) => ({ ...product, name_position: index + 1 }));
      const replicaNames = Object.keys(replicas).map((suffix) => `${indexName}_${suffix}`);
      await applySettings(client, indexName, { ...searchSettings, replicas: replicaNames });
      await configureSortReplicas(client, indexName);

      const recordIds = new Set(records.map(({ objectID }) => objectID));
      const obsoleteIds: string[] = [];
      await client.browseObjects<{ objectID: string }>({
        indexName,
        browseParams: { attributesToRetrieve: ["objectID"] },
        aggregator: ({ hits }) => {
          for (const { objectID } of hits) {
            if (!recordIds.has(objectID)) obsoleteIds.push(objectID);
          }
        },
      });

      if (records.length) {
        await client.saveObjects({ indexName, objects: records, waitForTasks: true });
      }
      if (obsoleteIds.length) {
        await client.deleteObjects({ indexName, objectIDs: obsoleteIds, waitForTasks: true });
      }
      console.log(`Indexed ${records.length} products in ${indexName}.`);
    });
  } finally {
    await sql.end();
  }
}

indexProducts().catch((error: unknown) => {
  const errorType = error instanceof Error ? error.name : "UnknownError";
  console.error(`Could not index products (${errorType}). Check the index name, credentials and Algolia write permissions.`);
  process.exitCode = 1;
});
