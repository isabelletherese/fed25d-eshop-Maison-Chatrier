import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

const prefix = `test-${randomUUID()}`;
const coat = `${prefix}-coat`;
const trousers = `${prefix}-trousers`;
const photo = "/catalog/03-ullkappa-med-balte-01-framifran.png";
const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
let sql: ReturnType<typeof postgres>;

beforeAll(async () => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for product details fixtures.");
  sql = postgres(databaseUrl, { prepare: false });

  await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [{ position }] = await transaction<{ position: number }[]>`
      select coalesce(max(collection_position), 0) as position from products
    `;
    await transaction`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore,
         collection_position, details_composition, care_craftsmanship)
      values
        (${coat}, ${coat}, 'outerwear', 'Black', 'Test fit', array[${photo}]::text[],
         20000, ${position + 1}, 'Wool shell and silk lining.', 'Store on a broad hanger.'),
        (${trousers}, ${trousers}, 'trousers', 'Black', 'Test fit', array[${photo}]::text[],
         20000, ${position + 2}, 'Cotton twill.', '   ')
    `;
  });
});

afterAll(async () => {
  if (!sql) return;
  try {
    await sql`delete from products where slug in (${coat}, ${trousers})`;
  } finally {
    await sql.end();
  }
});

async function fetchDisclosures(slug: string) {
  const response = await fetch(new URL(`/products/${slug}`, baseUrl), { redirect: "manual" });
  expect(response.status).toBe(200);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  const disclosures = html.match(/<details\b[^>]*>[\s\S]*?<\/details>/g) ?? [];
  return {
    composition: disclosures.find((section) => /<summary[^>]*>Details &amp; composition/.test(section)),
    care: disclosures.find((section) => /<summary[^>]*>Care &amp; craftsmanship/.test(section)),
  };
}

test("C9: each garment shows its own saved text and falls back only in the blank section", async () => {
  const coatDetails = await fetchDisclosures(coat);
  const trouserDetails = await fetchDisclosures(trousers);

  expect(coatDetails.composition).toContain("Wool shell and silk lining.");
  expect(coatDetails.care).toContain("Store on a broad hanger.");
  expect(trouserDetails.composition).toContain("Cotton twill.");
  expect(trouserDetails.care).toContain("Care and craftsmanship details are currently unavailable.");
});
