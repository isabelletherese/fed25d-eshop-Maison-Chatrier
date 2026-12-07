import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const slug = `test-reserved-stock-${crypto.randomUUID()}`;
const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

afterAll(async () => {
  try {
    await sql`delete from orders where full_name = ${slug}`;
    await sql`delete from products where slug = ${slug}`;
  } finally {
    await sql.end();
  }
});

test("C3 and O2: the product and bag reflect a reservation, its release, and a sale", async () => {
  const sizeId = await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [product] = await transaction`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${slug}, ${slug}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'],
        125000, (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
    const [size] = await transaction`
      insert into product_sizes (product_id, size, stock)
      values (${product.id}, 'S', 1)
      returning id
    `;
    return size.id as string;
  });
  const [order] = await sql`
    insert into orders (full_name, street_address, postcode, city, payment_status)
    values (${slug}, 'Test street 1', '12345', 'Stockholm', 'pending')
    returning id
  `;
  await sql`
    insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
    values (${order.id}, ${sizeId}, ${slug}, 'S', 125000, 1)
  `;

  async function check(stock: number, label?: string) {
    const [page, quote] = await Promise.all([
      fetch(new URL(`/products/${slug}`, baseUrl)),
      fetch(new URL("/api/bag/quote", baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ productSizeId: sizeId, quantity: 1 }] }),
      }),
    ]);
    expect(page.status).toBe(200);
    expect(quote.status).toBe(200);
    expect((await quote.json()).lines).toMatchObject([{ productSizeId: sizeId, stock }]);

    const html = await page.text();
    const option = Array.from(html.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g), ([match]) => match)
      .find((match) => match.includes(`value="${sizeId}"`));
    expect(option).toBeDefined();
    if (label) {
      expect(option).toMatch(/<input\b[^>]*\bdisabled(?:=|\s|>)/);
      expect(option).toContain(label);
    } else {
      expect(option).not.toMatch(/<input\b[^>]*\bdisabled(?:=|\s|>)/);
    }
  }

  await check(0, "Temporarily unavailable");

  await sql`update orders set payment_status = 'cancelled' where id = ${order.id}`;
  await check(1);

  await sql.begin(async (transaction) => {
    // The payment webhook will perform this transition in ticket 27.
    await transaction`update orders set payment_status = 'paid' where id = ${order.id}`;
    await transaction`update product_sizes set stock = 0 where id = ${sizeId}`;
  });
  await check(0, "Sold out");
});
