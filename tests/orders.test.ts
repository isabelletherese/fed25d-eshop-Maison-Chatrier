import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const slug = `test-order-${crypto.randomUUID()}`;
const foreignEmail = `${slug}@example.com`;
const address = { firstName: slug, lastName: "Shopper", streetAddress: "Testgatan 1", postcode: "111 22", city: "Stockholm", countryCode: "SE" };
const fullName = `${address.firstName} ${address.lastName}`;
let productId: string;
let smallId: string;
let mediumId: string;
let cookie: string;

beforeAll(async () => {
  const signIn = await fetch(new URL("/api/auth/sign-in", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.TEST_USER_EMAIL, password: process.env.TEST_USER_PASSWORD }),
  });
  expect(signIn.status).toBe(200);
  cookie = signIn.headers.get("set-cookie")!.split(";")[0];

  await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [product] = await transaction<{ id: string }[]>`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${slug}, ${slug}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'], 125000,
        (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
    productId = product.id;
    const sizes = await transaction<{ id: string; size: string }[]>`
      insert into product_sizes (product_id, size, stock)
      values (${productId}, 'S', 3), (${productId}, 'M', 1)
      returning id, size
    `;
    smallId = sizes.find(({ size }) => size === "S")!.id;
    mediumId = sizes.find(({ size }) => size === "M")!.id;
  });
});

afterAll(async () => {
  try {
    await sql`delete from orders where full_name = ${slug}`;
    await sql`delete from orders where full_name = ${fullName}`;
    await sql`delete from auth.users where email = ${foreignEmail}`;
    await sql`delete from products where slug = ${slug}`;
  } finally {
    await sql.end();
  }
});

function place(items: { productSizeId: string; quantity: number }[],
  details: typeof address & {
    promoCode?: string; phoneNumber?: string; contactEmail?: string; isGift?: boolean; giftNote?: string;
  } = address, session = cookie) {
  return fetch(new URL("/api/orders", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: session },
    body: JSON.stringify({ items, ...details }),
  });
}

test("O2 lets a signed-out shopper open checkout and choose to sign in", async () => {
  const checkout = await fetch(new URL("/checkout", baseUrl), { redirect: "manual" });
  expect(checkout.status).toBe(200);
  const html = (await checkout.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  expect(html).toContain("Already have an account?");
  expect(html).toContain('href="/sign-in?returnTo=/checkout"');
  expect(html).toContain('name="contactEmail"');
  expect(html).toContain("Place order");
});

test("O2 rejects missing delivery fields and leaves stock intact when a size runs short", async () => {
  const items = [{ productSizeId: smallId, quantity: 1 }, { productSizeId: mediumId, quantity: 2 }];
  const missingEmail = await place(items, address, "");
  expect(missingEmail.status).toBe(400);
  expect(await missingEmail.json()).toMatchObject({ fields: ["contactEmail"] });

  const missing = await place(items, { ...address, postcode: " " });
  expect(missing.status).toBe(400);
  expect(await missing.json()).toMatchObject({ fields: ["postcode"] });

  const shortage = await place(items);
  expect(shortage.status).toBe(409);
  expect(await shortage.json()).toMatchObject({ productName: slug, size: "M" });
  expect(await sql`select id from orders where full_name = ${fullName}`).toHaveLength(0);
  expect(await sql`select size, stock from product_sizes where product_id = ${productId} order by size`)
    .toMatchObject([{ size: "M", stock: 1 }, { size: "S", stock: 3 }]);
});

test("O2 and O3 save a guest gift order and limit confirmation to its browser", async () => {
  const contactEmail = `${slug}-guest@example.com`;
  const giftNote = "Happy birthday!";
  const foreignDelivery = await place([{ productSizeId: mediumId, quantity: 1 }],
    { ...address, contactEmail, countryCode: "FR" }, "");
  expect(foreignDelivery.status).toBe(400);
  expect(await foreignDelivery.json()).toEqual({ error: "We only deliver within Sweden." });
  expect(await sql`select id from orders where full_name = ${fullName}`).toHaveLength(0);
  expect(await sql`select stock from product_sizes where id = ${mediumId}`).toEqual([{ stock: 1 }]);
  const response = await place([{ productSizeId: mediumId, quantity: 1 }],
    { ...address, contactEmail, isGift: true, giftNote }, "");
  expect(response.status).toBe(201);
  const { confirmationUrl } = await response.json();
  const guestCookie = response.headers.get("set-cookie");
  expect(guestCookie).toContain("HttpOnly");
  const url = new URL(confirmationUrl, baseUrl);
  expect((await fetch(url)).status).toBe(404);
  expect((await fetch(url, { headers: { Cookie: cookie } })).status).toBe(404);
  const confirmation = await fetch(url, { headers: { Cookie: guestCookie!.split(";")[0] } });
  expect(confirmation.status).toBe(200);
  const confirmationHtml = await confirmation.text();
  expect(confirmationHtml.includes("Order confirmation")).toBe(true);
  expect(/<a\b[^>]*href="\/"[^>]*>Back to home<\/a>/.test(confirmationHtml)).toBe(true);
  expect(url.pathname).toMatch(/^\/orders\/[\da-f-]+$/);
  const id = url.pathname.slice("/orders/".length);
  expect(await sql`select user_id, contact_email, is_gift, gift_note from orders where id = ${id}`)
    .toMatchObject([{ user_id: null, contact_email: contactEmail, is_gift: true, gift_note: giftNote }]);
});

test("O2 and O3 place an order, decrement stock, and show a private price snapshot", async () => {
  const items = [{ productSizeId: smallId, quantity: 2 }];
  const invalid = await place(items, { ...address, promoCode: "INVALID" });
  expect(invalid.status).toBe(400);

  const phoneNumber = "+46 70 123 45 67";
  const response = await place(items, { ...address, phoneNumber, promoCode: " maison10 " });
  expect(response.status).toBe(201);
  const { confirmationUrl } = await response.json();
  expect(confirmationUrl).toMatch(/^\/orders\/[\da-f-]+$/);
  const id = confirmationUrl.split("/").at(-1);
  expect(await sql`select full_name, phone_number, promo_code, discount_ore from orders where id = ${id}`)
    .toMatchObject([{ full_name: fullName, phone_number: phoneNumber, promo_code: "MAISON10", discount_ore: 25000 }]);
  expect(await sql`select stock from product_sizes where id = ${smallId}`).toMatchObject([{ stock: 1 }]);

  await sql`update products set name = ${slug + "-renamed"}, price_ore = 200000 where id = ${productId}`;
  const confirmation = await fetch(new URL(confirmationUrl, baseUrl), { headers: { Cookie: cookie } });
  expect(confirmation.status).toBe(200);
  const html = (await confirmation.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[^>]*-->/g, "");
  expect(/<a\b[^>]*href="\/"[^>]*>Back to home<\/a>/.test(html)).toBe(true);
  expect(html).toContain(id);
  expect(html).toContain(slug);
  expect(html).toContain("Size S");
  expect(html).toContain("Quantity 2");
  expect(html).toMatch(/1[\s\u00a0]250,00/);
  expect(html).toContain("Discount (MAISON10)");
  expect(html).toMatch(/2[\s\u00a0]250,00/);
  expect(html).not.toContain(slug + "-renamed");

  const [foreign] = await sql<{ id: string }[]>`
    with shopper as (
      insert into auth.users (id, email) values (gen_random_uuid(), ${foreignEmail}) returning id
    )
    insert into orders (user_id, full_name, street_address, postcode, city)
    select id, ${slug}, 'Testgatan 2', '111 22', 'Stockholm' from shopper returning id
  `;
  await sql`
    insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
    values (${foreign.id}, ${mediumId}, ${slug}, 'M', 125000, 1)
  `;
  const privateOrder = await fetch(new URL(`/orders/${foreign.id}`, baseUrl), { headers: { Cookie: cookie } });
  expect(privateOrder.status).toBe(404);
});
