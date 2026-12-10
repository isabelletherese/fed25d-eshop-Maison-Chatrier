import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

test("C4: visitors can read Savoir-faire and see the atelier photos", async () => {
  const response = await fetch(new URL("/savoir-faire", baseUrl));

  expect(response.status).toBe(200);

  const html = await response.text();
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  for (const heading of ["Savoir-faire", "Materials", "Patternmaking", "Sewing", "Finishing"]) {
    expect(main).toMatch(new RegExp(`<h[12]\\b[^>]*>${heading}</h[12]>`));
  }
  for (const excerpt of [
    "weight and drape of the cloth",
    "cut and fitted in a first sample",
    "Pressing each seam",
    "Hems, linings and fastenings",
  ]) {
    expect(main).toContain(excerpt);
  }
  expect(main).toMatch(/<img\b[^>]*atelier-worktable\.jpg/);
  expect(main).toMatch(/<img\b[^>]*atelier-stitching\.jpg/);
});

test("C4: Home and The Maison footer link to Savoir-faire", async () => {
  const response = await fetch(new URL("/", baseUrl));

  expect(response.status).toBe(200);

  const html = await response.text();
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? "";
  expect(main).toMatch(/<img\b[^>]*atelier-worktable\.jpg/);
  expect(main).toMatch(/<a\b[^>]*href="\/savoir-faire"[^>]*>Inside the atelier/);
  expect(footer).toMatch(/<h2\b[^>]*>The Maison<\/h2>\s*<a\b[^>]*href="\/savoir-faire"[^>]*>Savoir-faire<\/a>/);
});
