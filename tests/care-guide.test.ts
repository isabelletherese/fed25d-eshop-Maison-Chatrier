import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

async function fetchPage(path: string, cookie = "") {
  const response = await fetch(new URL(path, baseUrl), {
    headers: { Cookie: cookie },
    redirect: "manual",
  });
  expect(response.status).toBe(200);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
}

test("C7: shoppers can read the public care guide", async () => {
  const html = await fetchPage("/care-guide");
  expect(html).toMatch(/<h1[^>]*>Care guide<\/h1>/);
  expect(html).toMatch(/<h2[^>]*>Airing<\/h2>/);
  expect(html).toMatch(/<h2[^>]*>Storage<\/h2>/);
  expect(html).toMatch(/<h2[^>]*>Wool and knits<\/h2>/);
  expect(html).toContain("Air garments between wears");
  expect(html).toContain("Store clean, dry garments");
  expect(html).toContain("use a detergent suitable for wool");
  expect(html).toContain("Always follow the garment’s care label");
});

test("C7: the footer links to the guide under Client services", async () => {
  const html = await fetchPage("/care-guide");
  const footer = html.match(/<footer[\s>][\s\S]*?<\/footer>/)?.[0];
  const clientServices = footer?.split(/<h2[^>]*>Client services<\/h2>/)[1]?.split("</div>")[0];
  expect(clientServices).toMatch(/<a[^>]*href="\/care-guide"[^>]*>Care guide<\/a>/);
});

test("C7: the product links to the guide inside Care & craftsmanship", async () => {
  const html = await fetchPage("/products/sculpted-coat");
  const disclosures = html.match(/<details[\s>][\s\S]*?<\/details>/g) ?? [];
  const care = disclosures.find((disclosure) =>
    /<summary[^>]*>Care &amp; craftsmanship/.test(disclosure),
  );
  expect(care).toMatch(/<\/summary>[\s\S]*?<a[^>]*href="\/care-guide"[^>]*>Read our care guide<\/a>/);
});

test("C7: signed-in shoppers can reach the guide from My account", async () => {
  const login = await fetch(new URL("/api/auth/sign-in", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.TEST_USER_EMAIL,
      password: process.env.TEST_USER_PASSWORD,
    }),
  });
  expect(login.status).toBe(200);
  const cookie = login.headers.getSetCookie().map((header) => header.split(";")[0]).join("; ");
  const html = await fetchPage("/account", cookie);
  const links = html.match(/<a[^>]*href="\/care-guide"[^>]*>[\s\S]*?<\/a>/g) ?? [];
  expect(links.some((link) => link.includes(">Discover how to care for your Maison pieces"))).toBe(true);
});
