import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const detailsUrl = new URL("/account/personal-details", baseUrl);
const endpoint = new URL("/api/account/personal-details", baseUrl);
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const fixture = `test-personal-details-${crypto.randomUUID()}`;
const email = `${fixture}@example.com`;
const password = "Maison-test-password-42";

afterAll(async () => {
  try {
    await sql`delete from auth.users where email = ${email}`;
  } finally {
    await sql.end();
  }
});

function submit(url: URL, method: "POST" | "PATCH", body: object, cookie = "") {
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

async function page(path: string, cookie: string) {
  const response = await fetch(new URL(path, baseUrl), { headers: { Cookie: cookie } });
  expect(response.status).toBe(200);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
}

test("A4 requires sign-in for the page and profile updates", async () => {
  const update = await submit(endpoint, "PATCH", { fullName: fixture });
  expect(update.status).toBe(401);

  const response = await fetch(detailsUrl);
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(
    new URL(response.url).pathname === "/sign-in" ||
    /<meta\b[^>]*http-equiv="refresh"[^>]*url=\/sign-in"/.test(html),
  ).toBe(true);
});

test("A4 saves personal details independently of the shopper's orders", async () => {
  const registration = await submit(new URL("/api/auth/sign-up", baseUrl), "POST", { email, password });
  expect(registration.status).toBe(202);
  const [shopper] = await sql<{ id: string; confirmation_token: string }[]>`
    select id, confirmation_token from auth.users where email = ${email}
  `;
  if (shopper.confirmation_token) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.searchParams.set("token_hash", shopper.confirmation_token);
    expect((await fetch(link, { redirect: "manual" })).status).toBe(303);
  }
  const login = await submit(new URL("/api/auth/sign-in", baseUrl), "POST", { email, password });
  expect(login.status).toBe(200);
  const cookie = login.headers.get("set-cookie")!.split(";")[0];

  const empty = await page(detailsUrl.pathname, cookie);
  expect(empty).toContain(email);
  expect(empty).toMatch(/<input\b(?=[^>]*name="fullName")(?=[^>]*value="")[^>]*>/);
  expect(empty).toMatch(/<input\b(?=[^>]*name="phoneNumber")(?=[^>]*value="")[^>]*>/);

  const orderName = `${fixture}-recipient`;
  const orderPhone = "070 100 20 30";
  const [order] = await sql<{ id: string }[]>`
    insert into orders (user_id, full_name, phone_number, street_address, postcode, city)
    values (${shopper.id}, ${orderName}, ${orderPhone}, 'Testgatan 1', '111 22', 'Stockholm')
    returning id
  `;

  const [size] = await sql<{ id: string }[]>`
    select id from product_sizes order by id limit 1
  `;
  await sql`
    insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
    values (${order.id}, ${size.id}, ${fixture}, 'S', 45000, 1)
  `;

  const prefilled = await page(detailsUrl.pathname, cookie);
  expect(prefilled).toContain(`value="${orderName}"`);
  expect(prefilled).toContain(`value="${orderPhone}"`);

  const profileName = `${fixture}-profile`;
  const profilePhone = "070 200 30 40";
  const saved = await submit(endpoint, "PATCH", { fullName: profileName, phoneNumber: profilePhone }, cookie);
  expect(saved.status).toBe(200);
  expect(await page(detailsUrl.pathname, cookie)).toContain(`value="${profilePhone}"`);
  expect(await page("/account", cookie)).toContain(profilePhone);

  const invalid = await submit(endpoint, "PATCH", { fullName: " ", phoneNumber: "" }, cookie);
  expect(invalid.status).toBe(400);
  expect(await page(detailsUrl.pathname, cookie)).toContain(`value="${profilePhone}"`);

  const cleared = await submit(endpoint, "PATCH", { fullName: profileName, phoneNumber: "" }, cookie);
  expect(cleared.status).toBe(200);
  const details = await page(detailsUrl.pathname, cookie);
  expect(details).toContain(`value="${profileName}"`);
  expect(details).toMatch(/<input\b(?=[^>]*name="phoneNumber")(?=[^>]*value="")[^>]*>/);
  const overview = await page("/account", cookie);
  expect(overview).toContain(profileName);
  expect(overview).not.toContain(orderPhone);
  expect(overview).not.toContain(profilePhone);
  expect(overview).toContain('href="/account/personal-details"');

  const [snapshot] = await sql`select full_name, phone_number from orders where id = ${order.id}`;
  expect(snapshot).toEqual({ full_name: orderName, phone_number: orderPhone });
});
