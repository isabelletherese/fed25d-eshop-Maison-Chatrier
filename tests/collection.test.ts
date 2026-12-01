import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

async function getCollection(params: Record<string, string> = {}) {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const url = new URL("/collection", baseUrl);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { redirect: "manual" });
  expect(response.status).toBe(200);
  return response.text();
}

function garmentNames(html: string) {
  const garments = html.match(/<ul\b[^>]*aria-label="Garments"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "";
  return Array.from(garments.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g), ([, name]) => name);
}

test("C2: the collection shows the six launch garments in curated order", async () => {
  const html = await getCollection();
  expect(html).not.toMatch(/<button\b[^>]*>\s*Apply\s*<\/button>/);
  expect(garmentNames(html).filter((name) => !name.startsWith("test-"))).toEqual([
    "The sculpted coat",
    "The cashmere shell",
    "The tailored trouser",
    "The belted wrap coat",
    "The ribbed shell",
    "The pleated trouser",
  ]);
});

test("C2: a garment card shows its image, name, color, and SEK price together", async () => {
  const html = await getCollection({ category: "outerwear", sort: "price-asc" });
  const cards = Array.from(html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g), ([, card]) => card);
  const coat = cards.find((card) => card.includes("<h2>The belted wrap coat</h2>"));

  expect(coat).toBeDefined();
  const image = coat?.match(/<img\b[^>]*>/)?.[0] ?? "";
  expect(image).toContain('alt="The belted wrap coat"');
  const source = image.match(/\ssrc="([^"]+)"/)?.[1] ?? "";
  const imageUrl = new URL(source, "http://localhost");
  expect(imageUrl.searchParams.get("url") ?? imageUrl.pathname).toBe("/catalog/coat.jpg");
  expect(coat).toContain(">Black</p>");
  expect(coat).toMatch(/>14\s900,00\s(?:kr|SEK)<\/span>/);
});

describe("C2: collection controls", () => {
  const prefix = `test-${randomUUID()}`;
  const lowerPrice = `${prefix} coat lower`;
  const higherPrice = `${prefix} coat higher`;
  const search = `${prefix.toUpperCase()} CoAt`;
  const filters = { category: "outerwear", q: search };
  let sql: ReturnType<typeof postgres>;

  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error("DATABASE_URL is required for collection fixtures.");
    sql = postgres(databaseUrl, { prepare: false });
    await sql.begin(async (transaction) => {
      // Reserve fixture positions without racing another run of this suite.
      await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
      const [{ position }] = await transaction<{ position: number }[]>`
        select coalesce(max(collection_position), 0) as position from products
      `;
      await transaction`
        insert into products
          (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
        values
          (${`${prefix}-higher`}, ${higherPrice}, 'outerwear', 'Black', 'Test fit', array['/catalog/coat.jpg'], 20000, ${position + 1}),
          (${`${prefix}-lower`}, ${lowerPrice}, 'outerwear', 'Black', 'Test fit', array['/catalog/coat.jpg'], 10000, ${position + 2}),
          (${`${prefix}-top`}, ${`${prefix} coat top`}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'], 30000, ${position + 3}),
          (${`${prefix}-jacket`}, ${`${prefix} jacket`}, 'outerwear', 'Black', 'Test fit', array['/catalog/coat.jpg'], 40000, ${position + 4})
      `;
    });
  });

  afterAll(async () => {
    if (!sql) return;
    try {
      await sql`delete from products where slug in (
        ${`${prefix}-higher`}, ${`${prefix}-lower`}, ${`${prefix}-top`}, ${`${prefix}-jacket`}
      )`;
    } finally {
      await sql.end();
    }
  });

  test("category and mixed-case partial name search both apply", async () => {
    expect(garmentNames(await getCollection(filters))).toEqual([higherPrice, lowerPrice]);
  });

  test("matching garments can be sorted by price in both directions", async () => {
    const ascending = await getCollection({ ...filters, sort: "price-asc" });
    expect(garmentNames(ascending)).toEqual([lowerPrice, higherPrice]);
    expect(ascending).toContain(`value="${search}"`);
    expect(ascending).toMatch(/<option(?=[^>]*value="outerwear")(?=[^>]*selected)[^>]*>/);
    expect(ascending).toMatch(/<option(?=[^>]*value="price-asc")(?=[^>]*selected)[^>]*>/);

    const descending = await getCollection({ ...filters, sort: "price-desc" });
    expect(garmentNames(descending)).toEqual([higherPrice, lowerPrice]);
    expect(descending).toMatch(/<option(?=[^>]*value="price-desc")(?=[^>]*selected)[^>]*>/);
  });

  test("matching garments can be sorted by name in both directions", async () => {
    const ascending = await getCollection({ ...filters, sort: "name-asc" });
    expect(garmentNames(ascending)).toEqual([higherPrice, lowerPrice]);
    expect(ascending).toMatch(/<option(?=[^>]*value="name-asc")(?=[^>]*selected)[^>]*>/);

    const descending = await getCollection({ ...filters, sort: "name-desc" });
    expect(garmentNames(descending)).toEqual([lowerPrice, higherPrice]);
    expect(descending).toMatch(/<option(?=[^>]*value="name-desc")(?=[^>]*selected)[^>]*>/);
  });

  test("an empty result keeps the search, category, and sort visible", async () => {
    const query = `${prefix} missing`;
    const html = await getCollection({ category: "outerwear", q: query, sort: "price-desc" });
    expect(html).toContain("No garments match your search.");
    expect(html).toContain(`value="${query}"`);
    expect(html).toMatch(/<option(?=[^>]*value="outerwear")(?=[^>]*selected)[^>]*>/);
    expect(html).toMatch(/<option(?=[^>]*value="price-desc")(?=[^>]*selected)[^>]*>/);
    expect(garmentNames(html)).toEqual([]);
  });
});
