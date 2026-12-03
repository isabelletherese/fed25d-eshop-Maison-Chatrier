import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

const prefix = `test-${randomUUID()}`;
const single = `${prefix}-single`;
const multiple = `${prefix}-multiple`;
const fifteen = `${prefix}-fifteen`;
const front = "/catalog/03-ullkappa-med-balte-01-framifran.png";
const back = "/catalog/03-ullkappa-med-balte-02-snett-bakifran.png";
let sql: ReturnType<typeof postgres>;

beforeAll(async () => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for gallery fixtures.");
  sql = postgres(databaseUrl, { prepare: false });
  await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [{ position }] = await transaction<{ position: number }[]>`
      select coalesce(max(collection_position), 0) as position from products
    `;
    await transaction`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values
        (${single}, ${single}, 'outerwear', 'Black', 'Test fit', array[${front}]::text[], 20000, ${position + 1}),
        (${multiple}, ${multiple}, 'outerwear', 'Black', 'Test fit', array[${front}, ${back}]::text[], 20000, ${position + 2}),
        (${fifteen}, ${fifteen}, 'outerwear', 'Black', 'Test fit', array_fill(${front}::text, array[14]) || array[${back}]::text[], 20000, ${position + 3})
    `;
  });
});

afterAll(async () => {
  if (!sql) return;
  try {
    await sql`delete from products where slug in (${single}, ${multiple}, ${fifteen})`;
  } finally {
    await sql.end();
  }
});

async function getProductGallery(slug: string) {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL(`/products/${slug}`, baseUrl));
  expect(response.status).toBe(200);
  const html = await response.text();
  const gallery = html.match(/<section\b[^>]*aria-label="Product photos"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  expect(gallery).toBeDefined();
  return gallery ?? "";
}

function imagePaths(html: string) {
  return Array.from(html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g), ([, source]) => {
    const url = new URL(source, "http://localhost");
    return url.searchParams.get("url") ?? url.pathname;
  });
}

test("C3: the gallery starts on the first photo and shows thumbnails in order", async () => {
  const gallery = await getProductGallery(multiple);
  expect(imagePaths(gallery)).toEqual([front, front, back]);
  expect(gallery).toMatch(/<button\b[^>]*aria-label="Show photo 1"[^>]*aria-pressed="true"/);
  expect(gallery).toMatch(/<button\b[^>]*aria-label="Show photo 2"[^>]*aria-pressed="false"/);
  expect(gallery).toContain(">01 / 02<");
});

test("C3: a garment with one photo shows only its main image", async () => {
  const gallery = await getProductGallery(single);
  expect(imagePaths(gallery)).toEqual([front]);
  expect(gallery).not.toContain("<button");
  expect(gallery).not.toContain("01 / 01");
});


test("C3: the gallery renders all fifteen photos in stored order", async () => {
  const gallery = await getProductGallery(fifteen);
  expect(imagePaths(gallery)).toEqual([...Array(15).fill(front), back]);
  expect(gallery).toMatch(/<button\b[^>]*aria-label="Show photo 15"[^>]*>/);
  expect(gallery).toContain(">01 / 15<");
});
