import postgres from "postgres";
import { afterAll, afterEach, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const email = process.env.TEST_REGISTRATION_EMAIL?.trim().toLowerCase() ?? "";
const password = `Maison-test-${crypto.randomUUID()}`;
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
let createdUserId: string | undefined;

afterEach(async () => {
  if (!createdUserId) return;
  await sql`delete from auth.users where id = ${createdUserId} and email = ${email}`;
  createdUserId = undefined;
});

afterAll(() => sql.end());

function submit(path: string, address = email) {
  return fetch(new URL(path, baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: address, password, returnTo: "/checkout" }),
  });
}

async function registerTestUser() {
  if (!email) throw new Error("Set TEST_REGISTRATION_EMAIL to an unused address accepted by Supabase Auth.");

  const [existing] = await sql`select id from auth.users where lower(email) = ${email}`;
  if (existing) throw new Error("TEST_REGISTRATION_EMAIL already belongs to a Supabase Auth user.");

  const registration = await submit("/api/auth/sign-up");
  expect(registration.status).toBe(202);

  const [user] = await sql<{ id: string }[]>`select id from auth.users where email = ${email}`;
  expect(user).toBeDefined();
  createdUserId = user.id;
  return registration;
}

test("A1 rejects an invalid email confirmation link", async () => {
  const response = await fetch(new URL("/api/auth/confirm?token_hash=invalid", baseUrl), {
    redirect: "manual",
  });
  expect(response.status).toBe(400);
  expect(await response.text()).toContain("Invalid or expired confirmation link.");
});

test("A1 registers, requires email confirmation, and carries checkout through sign-in", async () => {
  const registration = await registerTestUser();
  expect(await registration.json()).toEqual({ message: "Check your email to confirm your account." });

  const duplicate = await submit("/api/auth/sign-up", email.toUpperCase());
  expect(duplicate.status).toBe(400);
  expect(await duplicate.json()).toEqual({
    error: "An account with this email already exists. Please sign in.",
  });

  const unconfirmed = await submit("/api/auth/sign-in");
  expect(unconfirmed.status).toBe(401);
  expect(await unconfirmed.json()).toEqual({ error: "Please check your email to confirm the sign-up" });

  const [user] = await sql`
    select confirmation_token from auth.users where email = ${email}
  `;
  const link = new URL("/api/auth/confirm", baseUrl);
  link.searchParams.set("token_hash", user.confirmation_token);
  link.searchParams.set("returnTo", "/checkout");
  const confirmed = await fetch(link, { redirect: "manual" });
  expect(confirmed.status).toBe(303);
  expect(confirmed.headers.get("location")).toBe(new URL("/sign-in?returnTo=%2Fcheckout", baseUrl).href);

  const signedIn = await submit("/api/auth/sign-in");
  expect(signedIn.status).toBe(200);
  expect(await signedIn.json()).toEqual({ returnTo: "/checkout" });
});
