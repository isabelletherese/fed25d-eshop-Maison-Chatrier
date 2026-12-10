import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const destination = "/delivery-and-returns";

async function fetchPage(path: string) {
  const response = await fetch(new URL(path, baseUrl), { redirect: "manual" });
  expect(response.status).toBe(200);
  return response.text();
}

test("C6: delivery and returns explains the boutique's terms", async () => {
  const html = await fetchPage(destination);
  expect(html).toMatch(/id="delivery"[^>]*>Complimentary Delivery<\/h2>/);
  expect(html).toContain("Delivery is limited to Sweden");
  expect(html).toContain("Shipping is complimentary");
  expect(html).toContain("signature packaging");
  expect(html).toMatch(/id="returns"[^>]*>Thoughtful Returns<\/h2>/);
  expect(html).toContain("30-day return window");
});

test.each(["/", "/bag"])("C6: %s links to both service sections", async (path) => {
  const html = await fetchPage(path);
  expect(html).toMatch(/<a[^>]*href="\/delivery-and-returns#delivery"[^>]*>Complimentary Delivery<\/a>/);
  expect(html).toMatch(/<a[^>]*href="\/delivery-and-returns#returns"[^>]*>Thoughtful Returns<\/a>/);
});

test("C6: the storefront footer links to delivery and returns under Client services", async () => {
  const html = await fetchPage("/");
  const footer = html.match(/<footer[\s>][\s\S]*?<\/footer>/)?.[0] ?? "";
  expect(footer).toMatch(/<h2[^>]*>Client services<\/h2>\s*<a[^>]*href="\/delivery-and-returns"[^>]*>Delivery &amp; returns<\/a>/);
});

test("C6: the product disclosure links to delivery and returns", async () => {
  const html = await fetchPage("/products/sculpted-coat");
  const disclosures = html.match(/<details[\s>][\s\S]*?<\/details>/g) ?? [];
  const delivery = disclosures.find((disclosure) =>
    /<summary[^>]*>Delivery &amp; returns/.test(disclosure),
  );
  expect(delivery).toMatch(/<\/summary>[\s\S]*?<a[^>]*href="\/delivery-and-returns"[^>]*>/);
});
