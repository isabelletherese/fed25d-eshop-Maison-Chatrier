import { expect, test } from "vitest";

test.each(["/", "/bag"])("O5: %s shows the boutique’s services in order", async (path) => {
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  const response = await fetch(new URL(path, baseUrl), { redirect: "manual" });

  expect(response.status).toBe(200);

  const html = await response.text();
  const main = html.match(/<main[\s>][\s\S]*?<\/main>/)?.[0] ?? "";
  expect(main).toMatch(
    /Complimentary Delivery[\s\S]*?On every order, beautifully packaged\.[\s\S]*?Thoughtful Returns[\s\S]*?Within 30 days, at your leisure\.[\s\S]*?Personal Assistance[\s\S]*?A dedicated advisor, just for you\./,
  );
});
