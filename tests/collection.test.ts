import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { algoliasearch } from "algoliasearch";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const indexName = process.env.ALGOLIA_INDEX_NAME;
const prefix = `test-${randomUUID()}`;
const names = ["Cobalt Coat", "Cobalt Trousers", "Cobalt Shell", "Cobalt Jacket", "Cobalt Cape"];
const slugs = names.map((_, index) => `${prefix}-${index}`);
const productNames = names.map((name) => `${prefix} ${name}`);
let sql: ReturnType<typeof postgres>;
let client: ReturnType<typeof algoliasearch>;

function rebuild() {
  execFileSync(process.execPath, ["scripts/index-products.mts", ...slugs], {
    timeout: 30_000,
  });
}

async function search(params: Record<string, string>, status = 200) {
  const url = new URL("/api/collection", baseUrl);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url);
  expect(response.status).toBe(status);
  return response.json();
}

test("C2: the search route rejects a page below one", async () => {
  await search({ page: "0" }, 400);
});

describe("C2: indexed collection", () => {
  beforeAll(async () => {
    const { DATABASE_URL, ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY } = process.env;
    if (!indexName || !/^maison_chatrier_products_test_[a-z0-9]+$/.test(indexName)) {
      throw new Error("Run the collection suite and its dev server with the same isolated ALGOLIA_INDEX_NAME.");
    }
    if (!DATABASE_URL || !ALGOLIA_APP_ID || !ALGOLIA_WRITE_API_KEY) {
      throw new Error("Database and Algolia credentials are required for collection fixtures.");
    }
    client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY);
    sql = postgres(DATABASE_URL, { prepare: false });
    await sql.begin(async (transaction) => {
      await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
      const [{ position }] = await transaction<{ position: number }[]>`
        select coalesce(max(collection_position), 0) as position from products
      `;
      for (const [index, slug] of slugs.entries()) {
        await transaction`
          insert into products
            (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
          values
            (${slug}, ${productNames[index]}, 'outerwear', 'Black', 'Test fit',
             array['/catalog/coat.jpg'], 20000, ${position + index + 1})
        `;
      }
    });
    rebuild();
  }, 60_000);

  afterAll(async () => {
    try {
      if (client && indexName) {
        // Detach replicas before deleting indices so Algolia permits their removal.
        const { taskID } = await client.setSettings({ indexName, indexSettings: { replicas: [] } });
        await client.waitForTask({ indexName, taskID });
        for (const suffix of ["", "_price_asc", "_price_desc", "_name_asc", "_name_desc"]) {
          const replica = indexName + suffix;
          const { taskID } = await client.deleteIndex({ indexName: replica });
          await client.waitForTask({ indexName: replica, taskID });
        }
      }
    } finally {
      if (sql) {
        try {
          await sql`delete from products where slug in ${sql(slugs)}`;
        } finally {
          await sql.end();
        }
      }
    }
  }, 60_000);

  test("C2: an empty query shows four garments in curated order", async () => {
    expect(await search({})).toMatchObject({
      products: productNames.slice(0, 4).map((name) => ({ name })),
      page: 1,
      totalPages: 2,
    });
    const response = await fetch(new URL("/collection", baseUrl));
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain(productNames[0]);
    expect(html).toContain("Page 1 of 2");
    expect(html).not.toContain(productNames[4]);
  });

  test("C2: the garment card shows the product link, image, color, and SEK price", async () => {
    const response = await fetch(new URL("/collection", baseUrl));
    expect(response.status).toBe(200);
    const html = await response.text();
    const card = Array.from(html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g), ([, item]) => item)
      .find((item) => item.includes(`<h2>${productNames[0]}</h2>`));
    expect(card).toContain(`href="/products/${slugs[0]}"`);
    expect(card).toContain(`alt="${productNames[0]}"`);
    expect(card).toContain(">Black</p>");
    expect(card).toMatch(/>200,00\s(?:kr|SEK)<\/span>/);
  });

  test("C2: prefixes, typos and pagination work with the same query", async () => {
    expect(await search({ q: "coba", page: "2" })).toMatchObject({
      products: [{ name: productNames[4] }],
      page: 2,
      totalPages: 2,
    });
    expect(await search({ q: "coblat" })).toMatchObject({
      products: productNames.slice(0, 4).map((name) => ({ name })),
    });
  });

  test("C2: a query without matches shows the empty state", async () => {
    expect(await search({ q: "unmatchable" })).toMatchObject({ products: [] });
    const response = await fetch(new URL("/collection?q=unmatchable", baseUrl));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("No garments match your search.");
  });

  test("C2: rebuilding preserves product IDs and removes obsolete records", async () => {
    const before = await search({});
    rebuild();
    expect(await search({})).toEqual(before);
    const updatedName = `${prefix} Indigo Coat`;
    await sql`update products set name = ${updatedName} where slug = ${slugs[0]}`;
    await sql`delete from products where slug = ${slugs[4]}`;
    rebuild();
    expect(await search({})).toMatchObject({
      products: [
        { objectID: before.products[0].objectID, name: updatedName },
        ...productNames.slice(1, 4).map((name) => ({ name })),
      ],
      totalPages: 1,
    });
  }, 90_000);
});
