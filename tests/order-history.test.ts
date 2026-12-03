import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const historyUrl = new URL("/orders", baseUrl);
const accountUrl = new URL("/account", baseUrl);
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const fixture = `test-history-${crypto.randomUUID()}`;
const email = `${fixture}@example.com`;
const password = "Maison-test-password-42";

afterAll(async () => {
  try {
    await sql`delete from orders where full_name = ${fixture}`;
    await sql`delete from products where slug = ${fixture}`;
    await sql`delete from auth.users where email = ${email}`;
  } finally {
    await sql.end();
  }
});

function submit(path: string, email: string, password: string) {
  return fetch(new URL(path, baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

async function signIn(email: string, password: string) {
  const response = await submit("/api/auth/sign-in", email, password);
  expect(response.status).toBe(200);
  return response.headers.get("set-cookie")!.split(";")[0];
}

function orderCards(html: string) {
  return html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [];
}

async function history(cookie: string, url = historyUrl) {
  const response = await fetch(url, { headers: { Cookie: cookie } });
  expect(response.status).toBe(200);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
}

test("A3 shows only the two latest own purchases and O4 shows the full history", async () => {
  const cookie = await signIn(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
  const [shopper] = await sql<{ id: string }[]>`
    select id from auth.users where email = ${process.env.TEST_USER_EMAIL!}
  `;

  const sizeId = await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [product] = await transaction<{ id: string }[]>`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${fixture}, ${fixture}, 'tops', 'Ivory', 'Test fit', array['/catalog/01-figurnara-stickad-topp-01-framifran.png'], 99900,
        (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
    const [size] = await transaction<{ id: string }[]>`
      insert into product_sizes (product_id, size, stock)
      values (${product.id}, 'S', 0) returning id
    `;
    return size.id;
  });

  async function createOrder(minutesAgo: number, userId: string | null) {
    const placedAt = new Date(Date.now() - minutesAgo * 60_000);
    const [order] = await sql<{ id: string }[]>`
      insert into orders (user_id, placed_at, full_name, street_address, postcode, city, promo_code, discount_ore)
      values (${userId}, ${placedAt}, ${fixture}, 'Testgatan 1', '111 22', 'Stockholm', 'MAISON10', 10000)
      returning id
    `;
    await sql`
      insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
      values (${order.id}, ${sizeId}, ${fixture}, 'S', 50000, 2)
    `;
    return { id: order.id, placedAt };
  }

  const delivered = await createOrder(24 * 60, shopper.id);
  const shipped = await createOrder(3 * 60, shopper.id);
  const processing = await createOrder(60, shopper.id);
  const placed = await createOrder(-1, shopper.id);
  const secondPreviewOrder = await createOrder(-0.5, shopper.id);
  const guest = await createOrder(-2, null);
  await sql`
    update orders set phone_number = '070 123 45 67' where id = ${placed.id}
  `;

  const account = await history(cookie, accountUrl);
  const preview = orderCards(account);
  expect(preview).toHaveLength(2);
  expect(preview[0]).toContain(`href="/orders/${placed.id}?from=history"`);
  expect(preview[1]).toContain(secondPreviewOrder.id);
  expect(account).not.toContain(guest.id);
  expect(account).toContain(process.env.TEST_USER_EMAIL!);
  expect(account).toContain("Details from your latest order");
  expect(account).toContain("070 123 45 67");
  expect(account).toContain("Last shipping address");
  expect(account).toContain("Testgatan 1");

  const html = await history(cookie);
  const expected = [
    { ...placed, status: "Order placed" },
    { ...secondPreviewOrder, status: "Order placed" },
    { ...processing, status: "Processing" },
    { ...shipped, status: "Shipped" },
    { ...delivered, status: "Delivered" },
  ];
  const fixtureCards = orderCards(html).filter((card) => card.includes(fixture));
  expect(fixtureCards).toHaveLength(expected.length);
  for (const [index, { id, status, placedAt }] of expected.entries()) {
    const card = fixtureCards[index];
    expect(card.startsWith("<li><a ")).toBe(true);
    expect(card.includes(`href="/orders/${id}?from=history"`)).toBe(true);
    expect(card.endsWith("</a></li>")).toBe(true);
    expect(card.includes(`>${id}</span>`)).toBe(true);
    expect(card.includes(`>${status}</span>`)).toBe(true);
    expect(card.includes(`dateTime="${placedAt.toISOString()}"`)).toBe(true);
    expect(card).toMatch(/(?:SEK\s+900\.00|900,00\s+kr)/);
  }
  expect(html.includes(guest.id)).toBe(false);

  const confirmation = await fetch(new URL(`/orders/${placed.id}?from=history`, baseUrl), { headers: { Cookie: cookie } });
  expect(confirmation.status).toBe(200);
  const confirmationHtml = await confirmation.text();
  expect(confirmationHtml.includes("Order confirmation")).toBe(true);
  expect(/<a\b[^>]*href="\/orders"[^>]*>Back to My orders<\/a>/.test(confirmationHtml)).toBe(true);

  await sql`update orders set placed_at = now() - interval '1 hour' where id = ${placed.id} and full_name = ${fixture}`;
  const refreshed = await history(cookie);
  const refreshedOrder = orderCards(refreshed).find((card) => card.includes(placed.id));
  expect(refreshedOrder?.includes(">Processing</span>")).toBe(true);

  const signOut = await fetch(new URL("/api/auth/sign-out", baseUrl), {
    method: "POST",
    headers: { Cookie: cookie },
  });
  expect(signOut.status).toBe(204);
  expect(signOut.headers.get("set-cookie")).toMatch(/maison-session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/i);
  const signedOut = await fetch(historyUrl);
  const signedOutHtml = await signedOut.text();
  expect(signedOut.status).toBe(200);
  expect(signedOutHtml.includes(placed.id)).toBe(false);
  expect(
    new URL(signedOut.url).pathname === "/sign-in" ||
    /<meta\b[^>]*http-equiv="refresh"[^>]*url=\/sign-in"/.test(signedOutHtml),
  ).toBe(true);
});

test("A3 requires sign-in for My account", async () => {
  const response = await fetch(accountUrl);
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(
    new URL(response.url).pathname === "/sign-in" ||
    /<meta\b[^>]*http-equiv="refresh"[^>]*url=\/sign-in"/.test(html),
  ).toBe(true);
});

test("A3 and O4 show an empty account and history to a new shopper", async () => {
  const registration = await submit("/api/auth/sign-up", email, password);
  expect(registration.status).toBe(202);
  const [user] = await sql<{ confirmation_token: string }[]>`
    select confirmation_token from auth.users where email = ${email}
  `;
  if (user.confirmation_token) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.searchParams.set("token_hash", user.confirmation_token);
    const confirmed = await fetch(link, { redirect: "manual" });
    expect(confirmed.status).toBe(303);
  }

  const cookie = await signIn(email, password);
  const emptyAccount = await history(cookie, accountUrl);
  expect(emptyAccount).toContain(email);
  expect(emptyAccount).toContain("Welcome back.");
  expect(emptyAccount).toContain("No shipping address yet.");
  expect(emptyAccount).toContain("Previous purchases");
  expect(orderCards(emptyAccount)).toHaveLength(0);
  expect(await history(cookie)).toContain("You haven’t placed any orders yet.");
});
