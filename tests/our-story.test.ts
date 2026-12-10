import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

test("C5: visitors can read Our story without signing in", async () => {
  const response = await fetch(new URL("/our-story", baseUrl), { redirect: "manual" });
  expect(response.status).toBe(200);

  const html = await response.text();
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  expect(main).toMatch(/<h1\b[^>]*>Our story<\/h1>/);
  expect(main).toMatch(/silhouette/i);
  expect(main).toMatch(/proportion/i);
  expect(main).toMatch(/timeless/i);
  expect(main).toMatch(/worn and cared for over time/i);
  expect(main).toMatch(/sustainability.*ambition/i);
});

test("C5: an unknown story URL shows the storefront not-found page", async () => {
  const response = await fetch(new URL("/our-story/unknown", baseUrl));
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("This page could not be found");
});

test("C5: Collection, main navigation and footer link to Our story", async () => {
  const response = await fetch(new URL("/collection", baseUrl));
  expect(response.status).toBe(200);

  const html = await response.text();
  const navigation = html.match(/<nav\b[^>]*aria-label="Storefront"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? "";
  const maisonLinks = footer.match(/>The Maison<\/h2>([\s\S]*?)<\/div>/)?.[1] ?? "";

  expect(navigation).toMatch(/href="\/collection"[^>]*>Collection<\/a>\s*<a\b[^>]*href="\/our-story"[^>]*>The Maison<\/a>/);
  expect(main).toMatch(/<a\b[^>]*href="\/our-story"[^>]*>Explore our story/);
  expect(maisonLinks).toMatch(/<a\b[^>]*href="\/our-story"[^>]*>Our story<\/a>/);
});
