import { expect, test } from "vitest";

test("the homepage shows the shared Maison Chatrier storefront layout", async () => {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL("/", baseUrl), { redirect: "manual" });

  expect(response.status).toBe(200);

  const html = await response.text();
  const header = html.match(/<header[\s>][\s\S]*?<\/header>/)?.[0] ?? "";
  const footer = html.match(/<footer[\s>][\s\S]*?<\/footer>/)?.[0] ?? "";
  expect(header).toContain("Maison Chatrier");
  expect(header).toContain('href="/collection"');
  expect(footer).toContain("Maison Chatrier");
});

test("C1: visitors can explore the collection from the homepage", async () => {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL("/", baseUrl), { redirect: "manual" });

  expect(response.status).toBe(200);

  const html = await response.text();
  const main = html.match(/<main[\s>][\s\S]*?<\/main>/)?.[0] ?? "";
  expect(main).toMatch(/<a\b[^>]*\bhref="\/collection"[^>]*>Explore the collection<\/a>/);
});

test("C1: the homepage offers a silent looping hero film and a collection link", async () => {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL("/", baseUrl));

  expect(response.status).toBe(200);

  const html = await response.text();
  const hero = html.match(/<main\b[^>]*>\s*(<section\b[^>]*>[\s\S]*?<\/section>)/)?.[1] ?? "";
  const video = hero.match(/<video\b[^>]*>/)?.[0] ?? "";

  expect(hero).toContain('src="/videos/hero-film.mp4"');
  expect(video).toContain('poster="/catalog/home-hero.jpg"');
  expect(video).toContain('loop=""');
  expect(video).toContain('playsInline=""');
  expect(hero).toContain("min-[1301px]:aspect-video");
  expect(hero).toContain("Explore the collection");
  expect(hero).not.toContain("The art of restraint.");
  expect(hero).not.toContain("A study in silhouette");
});
