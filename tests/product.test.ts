import { expect, test } from "vitest";

test("C3: the sculpted coat shows its details and a disabled sold-out size", async () => {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL("/products/sculpted-coat", baseUrl));

  expect(response.status).toBe(200);

  const html = await response.text();
  expect(html).toMatch(/<h1\b[^>]*>The sculpted coat<\/h1>/);
  expect(html).toContain("A belted wool coat with a defined shoulder and a calf-length hem.");
  expect(html).toMatch(/<img\b[^>]*alt="The sculpted coat"[^>]*>/);
  expect(html).toMatch(/>Black<\//);
  expect(html).toMatch(/18\s500,00\s(?:kr|SEK)/);

  const sizes = html.match(/<fieldset\b[^>]*>[\s\S]*?<\/fieldset>/)?.[0] ?? "";
  const options = Array.from(sizes.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g), ([, label]) => label);
  expect(options).toHaveLength(4);
  expect(options[0]).toMatch(/<input\b[^>]*\bdisabled(?:=""|\s|\/?>)/);
  expect(options[0]).toContain(">XS<");
  expect(options[0]).toContain(">Sold out<");
  for (const [index, size] of ["S", "M", "L"].entries()) {
    expect(options[index + 1]).toContain(`>${size}<`);
    expect(options[index + 1]).toMatch(/<input\b[^>]*type="radio"/);
    expect(options[index + 1]).not.toMatch(/<input\b[^>]*\bdisabled\b/);
  }
  expect(html).toMatch(/<button\b[^>]*type="submit"[^>]*>Add to bag/);
});
