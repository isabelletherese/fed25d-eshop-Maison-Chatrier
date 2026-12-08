import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const pageUrl = new URL("/account/address-book", baseUrl);
const endpoint = new URL("/api/account/addresses", baseUrl);
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const fixture = `test-address-book-${crypto.randomUUID()}`;
const created: string[] = [];
const orderFixture = `${fixture}-order`;
const otherEmail = `${fixture}@example.com`;
const preferenceEmail = `${fixture}-preference@example.com`;
const otherPassword = "Maison-test-password-42";
const address = { fullName: fixture, streetAddress: "Testgatan 1", postcode: "123 45", city: "Stockholm", phoneNumber: "" };

afterAll(async () => {
  try {
    if (created.length) await sql`delete from shipping_addresses where id in ${sql(created)}`;
    await sql`delete from orders where full_name = ${orderFixture}`;
    await sql`delete from auth.users where email in (${otherEmail}, ${preferenceEmail})`;
  } finally {
    await sql.end();
  }
});

function post(url: URL, body: object, cookie = "") {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

async function addressBook(cookie: string) {
  const response = await fetch(pageUrl, { headers: { Cookie: cookie } });
  expect(response.status).toBe(200);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
}

async function signIn(email = process.env.TEST_USER_EMAIL!, password = process.env.TEST_USER_PASSWORD!) {
  const login = await post(new URL("/api/auth/sign-in", baseUrl), { email, password });
  expect(login.status).toBe(200);
  return login.headers.get("set-cookie")!.split(";")[0];
}

async function createAddress(cookie: string, fields: object) {
  const response = await post(endpoint, { ...address, ...fields }, cookie);
  expect(response.status).toBe(201);
  const { id } = await response.json();
  created.push(id);
  return new URL(`/api/account/addresses/${id}`, baseUrl);
}

function edit(url: URL, cookie: string, fields: object) {
  return fetch(url, {
    method: "PATCH",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ ...address, ...fields }),
  });
}

function remove(url: URL, cookie: string) {
  return fetch(url, { method: "DELETE", headers: { Cookie: cookie } });
}

test("A6 requires sign-in to open or add to the address book", async () => {
  expect((await post(endpoint, address)).status).toBe(401);

  const response = await fetch(pageUrl);
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(
    new URL(response.url).pathname === "/sign-in" ||
    /<meta\b[^>]*http-equiv="refresh"[^>]*url=\/sign-in"/.test(html),
  ).toBe(true);
});

test("A6 validates saved shipping addresses and shows new addresses first", async () => {
  const cookie = await signIn();

  const [existing] = await sql`
    select id from shipping_addresses
    where user_id = (select id from auth.users where email = ${process.env.TEST_USER_EMAIL!})
    and country_code = 'SE'
    limit 1
  `;
  const initial = await addressBook(cookie);
  expect(initial).toContain("Add address");
  if (existing) {
    expect(initial).toContain("Saved shipping addresses");
  } else {
    expect(initial).toContain("No saved addresses yet");
  }

  const invalid = await post(endpoint, { ...address, fullName: " ", postcode: "12 3456" }, cookie);
  expect(invalid.status).toBe(400);
  const { fieldErrors } = await invalid.json();
  expect(fieldErrors.fullName).toBeTruthy();
  expect(fieldErrors.postcode).toBeTruthy();

  const firstName = `${fixture}-first`;
  const secondName = `${fixture}-second`;
  for (const [fullName, postcode] of [[firstName, "123 45"], [secondName, "12345"]]) {
    const response = await post(endpoint, { ...address, fullName, postcode }, cookie);
    expect(response.status).toBe(201);
    const { id } = await response.json();
    created.push(id);
  }

  const rows = await sql<{ postcode: string; phone_number: string | null }[]>`
    select postcode, phone_number from shipping_addresses where id in ${sql(created)}
  `;
  expect(rows).toEqual([
    { postcode: "12345", phone_number: null },
    { postcode: "12345", phone_number: null },
  ]);

  const html = await addressBook(cookie);
  expect(html).toContain(firstName);
  expect(html).toContain(secondName);
  expect(html.indexOf(secondName)).toBeLessThan(html.indexOf(firstName));
  expect(html).toContain("123 45");

  const foreignName = `${fixture}-foreign`;
  const foreign = await post(endpoint, { ...address, fullName: foreignName, countryCode: "GB" }, cookie);
  if (foreign.ok) created.push((await foreign.json()).id);
  expect(foreign.status).toBe(400);
  expect((await foreign.json()).fieldErrors.countryCode).toBeTruthy();
  expect(await sql`select id from shipping_addresses where full_name = ${foreignName}`).toHaveLength(0);

  const [legacy] = await sql<{ id: string }[]>`
    insert into shipping_addresses (user_id, full_name, street_address, postcode, city, country_code)
    select id, ${foreignName}, 'Test Street 1', 'SW1A 1AA', 'London', 'GB'
    from auth.users where email = ${process.env.TEST_USER_EMAIL!}
    returning id
  `;
  created.push(legacy.id);
  const updated = await addressBook(cookie);
  expect(updated).toContain("Sweden");
  expect(updated).not.toContain("United Kingdom");
  expect(updated).not.toContain(foreignName);
});

test("A6 edits and deletes only saved addresses and preserves the order snapshot", async () => {
  const cookie = await signIn();
  const previous = await addressBook(cookie);
  const swedish = await createAddress(cookie, { fullName: `${fixture}-swedish`, region: "Stockholm County" });
  const order = await sql.begin(async (transaction) => {
    const [order] = await transaction<{ id: string }[]>`
      insert into orders (user_id, full_name, street_address, postcode, city, placed_at)
      select id, ${orderFixture}, 'Original Testgatan 101', '123 45', 'Stockholm', '2000-01-01T00:00:00Z'
      from auth.users where email = ${process.env.TEST_USER_EMAIL!}
      returning id
    `;
    await transaction`
      insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
      select ${order.id}, id, ${orderFixture}, size, 45000, 1 from product_sizes limit 1
    `;
    return order;
  });

  expect((await edit(swedish, "", {})).status).toBe(401);
  expect((await remove(swedish, "")).status).toBe(401);
  expect((await edit(swedish, cookie, { postcode: "incorrect" })).status).toBe(400);
  expect(await addressBook(cookie)).toContain(`${fixture}-swedish`);

  const updatedName = `${fixture}-updated`;
  expect((await edit(swedish, cookie, { fullName: updatedName, postcode: "54321" })).status).toBe(200);
  const foreignEdit = await edit(swedish, cookie, { countryCode: "GB" });
  expect(foreignEdit.status).toBe(400);
  expect((await foreignEdit.json()).fieldErrors.countryCode).toBeTruthy();

  const updated = await addressBook(cookie);
  expect(updated).toContain(updatedName);
  expect(updated).toContain("543 21");
  const [saved] = await sql`select region from shipping_addresses where id = ${swedish.pathname.split("/").at(-1)!}`;
  expect(saved.region).toBe("Stockholm County");
  expect((await remove(swedish, cookie)).status).toBe(204);
  const remaining = await addressBook(cookie);
  expect(remaining).not.toContain(updatedName);
  if (previous.includes("No saved addresses yet")) expect(remaining).toContain("No saved addresses yet");
  expect((await edit(swedish, cookie, {})).status).toBe(404);
  expect((await remove(swedish, cookie)).status).toBe(404);

  const confirmation = await fetch(new URL(`/orders/${order.id}`, baseUrl), { headers: { Cookie: cookie } });
  expect(confirmation.status).toBe(200);
  expect(await confirmation.text()).toContain(order.id);
  const [snapshot] = await sql`
    select full_name, street_address, postcode, city from orders where id = ${order.id}
  `;
  expect(snapshot).toEqual({
    full_name: orderFixture, street_address: "Original Testgatan 101", postcode: "123 45", city: "Stockholm",
  });
});

function setPreferred(url: URL, cookie: string, isPreferred: boolean) {
  return fetch(url, {
    method: "PATCH",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ isPreferred }),
  });
}

async function registerTestShopper(email: string) {
  const registration = await post(new URL("/api/auth/sign-up", baseUrl), { email, password: otherPassword });
  expect(registration.status).toBe(202);
  const [user] = await sql<{ confirmation_token: string }[]>`
    select confirmation_token from auth.users where email = ${email}
  `;
  if (user.confirmation_token) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.searchParams.set("token_hash", user.confirmation_token);
    expect((await fetch(link, { redirect: "manual" })).status).toBe(303);
  }
  return signIn(email, otherPassword);
}

test("A9 remembers the preferred address and fills it in at checkout", async () => {
  const cookie = await registerTestShopper(preferenceEmail);
  const firstName = `${fixture}-preference-first`;
  const secondName = `${fixture}-preference-second`;
  const first = await createAddress(cookie, {
    fullName: firstName, streetAddress: "Testgatan 31", phoneNumber: "0701234567",
  });

  async function checkoutInput(name = "streetAddress") {
    const response = await fetch(new URL("/checkout", baseUrl), { headers: { Cookie: cookie } });
    expect(response.status).toBe(200);
    const html = await response.text();
    return html.match(/<input[^>]*>/g)?.find((input) => input.includes(`name="${name}"`));
  }

  async function preferenceCheckbox(name: string) {
    const html = await addressBook(cookie);
    const card = html.match(/<li[^>]*>[\s\S]*?<\/li>/g)?.find((item) => item.includes(name));
    expect(card).toContain("Preferred address");
    return card!.match(/<input[^>]*type="checkbox"[^>]*>/)?.[0] ?? "";
  }

  expect(await preferenceCheckbox(firstName)).toContain('checked=""');
  expect(await preferenceCheckbox(firstName)).toContain('disabled=""');
  expect((await setPreferred(first, cookie, false)).status).toBe(409);
  const second = await createAddress(cookie, { fullName: secondName, streetAddress: "Testgatan 32" });
  expect(await preferenceCheckbox(firstName)).not.toContain('disabled=""');
  expect(await checkoutInput()).toContain('value="Testgatan 31"');
  expect(await checkoutInput("phoneNumber")).toContain('value="0701234567"');

  const otherCookie = await signIn();
  expect((await setPreferred(second, otherCookie, true)).status).toBe(404);
  expect(await preferenceCheckbox(firstName)).toContain('checked=""');
  expect(await preferenceCheckbox(secondName)).not.toContain('checked=""');

  expect((await setPreferred(second, cookie, true)).status).toBe(200);
  expect(await preferenceCheckbox(firstName)).not.toContain('checked=""');
  expect(await preferenceCheckbox(secondName)).toContain('checked=""');
  expect(await checkoutInput()).toContain('value="Testgatan 32"');

  expect((await setPreferred(second, cookie, false)).status).toBe(200);
  expect(await preferenceCheckbox(secondName)).not.toContain('checked=""');
  expect(await checkoutInput()).toContain('value=""');

  expect((await setPreferred(second, cookie, true)).status).toBe(200);
  expect((await remove(second, cookie)).status).toBe(204);
  expect(await preferenceCheckbox(firstName)).toContain('checked=""');
  expect(await preferenceCheckbox(firstName)).toContain('disabled=""');
  expect(await checkoutInput()).toContain('value="Testgatan 31"');
  expect((await remove(first, cookie)).status).toBe(204);
  expect(await checkoutInput()).toContain('value=""');
});

test("A6 rejects edits and deletion by another signed-in shopper", async () => {
  const otherCookie = await registerTestShopper(otherEmail);
  const ownerCookie = await signIn();
  const name = `${fixture}-private`;
  const url = await createAddress(ownerCookie, { fullName: name });
  expect(await addressBook(otherCookie)).not.toContain(name);
  expect((await edit(url, otherCookie, { fullName: `${fixture}-unexpected` })).status).toBe(404);
  expect((await remove(url, otherCookie)).status).toBe(404);
  expect(await addressBook(ownerCookie)).toContain(name);
});
