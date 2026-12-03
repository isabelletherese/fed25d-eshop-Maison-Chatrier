import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const pageUrl = new URL("/account/address-book", baseUrl);
const endpoint = new URL("/api/account/addresses", baseUrl);
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const fixture = `test-address-book-${crypto.randomUUID()}`;
const created: string[] = [];
const address = { fullName: fixture, streetAddress: "Testgatan 1", postcode: "123 45", city: "Stockholm", phoneNumber: "" };

afterAll(async () => {
  try {
    if (created.length) await sql`delete from shipping_addresses where id in ${sql(created)}`;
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
  const login = await post(new URL("/api/auth/sign-in", baseUrl), {
    email: process.env.TEST_USER_EMAIL,
    password: process.env.TEST_USER_PASSWORD,
  });
  expect(login.status).toBe(200);
  const cookie = login.headers.get("set-cookie")!.split(";")[0];

  const [existing] = await sql`
    select id from shipping_addresses
    where user_id = (select id from auth.users where email = ${process.env.TEST_USER_EMAIL!})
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

  for (const address of [
    { countryCode: "GB", postcode: "SW1A 1AA", region: "" },
    { countryCode: "CA", postcode: "M5V 2T6", region: "Ontario" },
    { countryCode: "HK", postcode: "", region: "" },
  ]) {
    const response = await post(endpoint, {
      fullName: `${fixture}-${address.countryCode}`,
      streetAddress: "Test Street 1",
      city: "Test City",
      ...address,
    }, cookie);
    expect(response.status).toBe(201);
    const { id } = await response.json();
    created.push(id);
    const [row] = await sql`
      select country_code, postcode, region from shipping_addresses where id = ${id}
    `;
    expect(row).toEqual({ country_code: address.countryCode, postcode: address.postcode || null, region: address.region || null });
  }

  const invalidCountry = await post(endpoint, { ...address, countryCode: "ZZ" }, cookie);
  expect(invalidCountry.status).toBe(400);
  expect((await invalidCountry.json()).fieldErrors.countryCode).toBeTruthy();

  const international = await addressBook(cookie);
  expect(international).toContain("SW1A 1AA");
  expect(international).toContain("United Kingdom");
  expect(international).toContain("Ontario");
  expect(international).toContain("Hong Kong");
  expect(international).toContain("Sweden");
});
