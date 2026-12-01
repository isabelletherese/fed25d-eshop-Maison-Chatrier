import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const slug = `test-bag-${crypto.randomUUID()}`;

afterAll(async () => {
  try {
    await sql`delete from products where slug = ${slug}`;
  } finally {
    await sql.end();
  }
});

test("O1 quotes two sizes separately and updates the total when the bag changes", async () => {
  const [product] = await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    return transaction`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${slug}, ${slug}, 'tops', 'Ivory', 'Test fit',
        array['/catalog/shell.jpg'], 125000, (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
  });
  const [small, medium] = await sql`
    insert into product_sizes (product_id, size, stock)
    values (${product.id}, 'S', 5), (${product.id}, 'M', 5)
    returning id
  `;

  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const quote = async (items: { productSizeId: string; quantity: number }[]) => {
    const response = await fetch(new URL("/api/bag/quote", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    expect(response.status).toBe(200);
    return response.json();
  };

  const first = await quote([
    { productSizeId: small.id, quantity: 1 },
    { productSizeId: medium.id, quantity: 2 },
  ]);
  expect(first.lines).toMatchObject([
    { productSizeId: small.id, size: "S", stock: 5, quantity: 1, unitPriceOre: 125000, lineTotalOre: 125000 },
    { productSizeId: medium.id, size: "M", stock: 5, quantity: 2, unitPriceOre: 125000, lineTotalOre: 250000 },
  ]);
  expect(first.totalOre).toBe(375000);

  await sql`update products set price_ore = 150000 where id = ${product.id}`;
  await sql`update product_sizes set stock = 0 where id = ${medium.id}`;
  const updated = await quote([{ productSizeId: medium.id, quantity: 3 }]);
  expect(updated.lines).toMatchObject([{ productSizeId: medium.id, stock: 0, quantity: 3 }]);
  expect(updated.totalOre).toBe(450000);
});
