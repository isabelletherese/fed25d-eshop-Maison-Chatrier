import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

test("C8: shoppers find the FAQ in Client services and read five expandable answers", async () => {
  const response = await fetch(new URL("/faq", baseUrl), { redirect: "manual" });
  expect(response.status).toBe(200);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? "";
  const clientServices = footer.split(/<h2[^>]*>Client services<\/h2>/)[1]?.split("</div>")[0];
  expect(clientServices).toMatch(/<a[^>]*href="\/faq"[^>]*>FAQ<\/a>/);

  const answers = main.match(/<details\b[^>]*>[\s\S]*?<\/details>/g) ?? [];
  const questions = answers.map((answer) => answer.match(/<summary\b[^>]*>([^<]+)/)?.[1]);
  expect(questions).toEqual([
    "Where do you deliver?",
    "How long do I have to make a return?",
    "Can I place an order without an account?",
    "Where can I find my order confirmation?",
    "How should I care for my garments?",
  ]);
  for (const answer of answers) {
    expect(answer.split(">")[0]).not.toMatch(/\s(?:open|name)(?:\s|=|$)/);
  }
  expect(answers[0]).toContain("Delivery is complimentary within Sweden");
  expect(answers[0]).toContain('href="/delivery-and-returns#delivery"');
  expect(answers[1]).toContain("30-day return window");
  expect(answers[1]).toContain('href="/delivery-and-returns#returns"');
  expect(answers[2]).toContain("You can check out as a guest");
  expect(answers[3]).toContain("payment status");
  expect(answers[4]).toContain("garment’s care label");
  expect(answers[4]).toContain('href="/care-guide"');
});
