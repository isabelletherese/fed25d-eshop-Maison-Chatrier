import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const endpoint = new URL("/api/account/email-change", baseUrl);
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const email = process.env.TEST_REGISTRATION_EMAIL?.trim().toLowerCase() ?? "";
const newEmail = process.env.TEST_EMAIL_CHANGE_EMAIL?.trim().toLowerCase() ?? "";
const password = `Maison-test-${crypto.randomUUID()}`;
let createdUserId: string | undefined;

afterAll(async () => {
  try {
    if (createdUserId) await sql`delete from auth.users where id = ${createdUserId}`;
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

test("A5 requires sign-in to request an email change", async () => {
  expect((await post(endpoint, { email: newEmail })).status).toBe(401);
});

test("A5 rejects an invalid email change confirmation", async () => {
  const confirm = new URL("/api/auth/confirm?type=email_change&token_hash=invalid", baseUrl);
  const response = await fetch(confirm, { redirect: "manual" });
  expect(response.status).toBe(400);
  expect(await response.text()).toContain("Invalid or expired confirmation link.");
});

test("A5 keeps the current email visible while a change is pending", async () => {
  if (!email || !newEmail || email === newEmail) {
    throw new Error("Set TEST_REGISTRATION_EMAIL and TEST_EMAIL_CHANGE_EMAIL to two distinct unused addresses accepted by Supabase Auth.");
  }
  const [existing] = await sql`select id from auth.users where lower(email) in (${email}, ${newEmail})`;
  if (existing) throw new Error("An email-change test address already belongs to a Supabase Auth user.");

  const registration = await post(new URL("/api/auth/sign-up", baseUrl), { email, password });
  expect(registration.status).toBe(202);
  const [user] = await sql<{ id: string; confirmation_token: string }[]>`
    select id, confirmation_token from auth.users where email = ${email}
  `;
  expect(user).toBeDefined();
  createdUserId = user.id;
  if (user.confirmation_token) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.searchParams.set("token_hash", user.confirmation_token);
    expect((await fetch(link, { redirect: "manual" })).status).toBe(303);
  }

  const login = await post(new URL("/api/auth/sign-in", baseUrl), { email, password });
  expect(login.status).toBe(200);
  const cookie = login.headers.get("set-cookie")!.split(";")[0];

  const usedEmail = await post(endpoint, { email: process.env.TEST_USER_EMAIL }, cookie);
  expect(usedEmail.status).toBe(400);
  expect(await usedEmail.json()).toEqual({ error: "That email address is already in use." });

  const requested = await post(endpoint, { email: newEmail }, cookie);
  expect(requested.status).toBe(202);

  const details = await fetch(new URL("/account/personal-details", baseUrl), { headers: { Cookie: cookie } });
  expect(details.status).toBe(200);
  const detailsHtml = await details.text();
  expect(detailsHtml).toContain(`>${email}</dd>`);
  expect(detailsHtml).toContain("Email change pending");
  expect(detailsHtml).toContain(newEmail);

  const account = await fetch(new URL("/account", baseUrl), { headers: { Cookie: cookie } });
  expect(account.status).toBe(200);
  const accountHtml = await account.text();
  expect(accountHtml).toContain(`>${email}</p>`);
  expect(accountHtml).not.toContain(newEmail);

  const [change] = await sql<{ email_change_token_current: string; email_change_token_new: string }[]>`
    select email_change_token_current, email_change_token_new from auth.users where id = ${createdUserId}
  `;
  const tokens = [change.email_change_token_current, change.email_change_token_new].filter(Boolean);
  expect(tokens.length).toBeGreaterThan(0);
  for (const [index, token] of tokens.entries()) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.search = new URLSearchParams({ type: "email_change", token_hash: token }).toString();
    const confirmation = await fetch(link, { redirect: "manual", headers: { Cookie: cookie } });
    if (index === tokens.length - 1) {
      expect(confirmation.status).toBe(303);
      expect(confirmation.headers.get("location")).toBe(new URL("/sign-in", baseUrl).href);
      expect(confirmation.headers.get("set-cookie")).toMatch(/maison-session=;/);
    } else {
      expect(confirmation.status).toBe(200);
      expect(await confirmation.text()).toContain("Check your other email address");
    }
  }

  const updatedLogin = await post(new URL("/api/auth/sign-in", baseUrl), { email: newEmail, password });
  expect(updatedLogin.status).toBe(200);
  const updatedCookie = updatedLogin.headers.get("set-cookie")!.split(";")[0];
  for (const path of ["/account/personal-details", "/account"]) {
    const page = await fetch(new URL(path, baseUrl), { headers: { Cookie: updatedCookie } });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain(newEmail);
  }
});
