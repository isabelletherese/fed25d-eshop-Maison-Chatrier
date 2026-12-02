import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const email = `test-registration-${crypto.randomUUID()}@example.com`;
const duplicateEmail = `test-registration-duplicate-${crypto.randomUUID()}@example.com`;
const password = "Maison-test-password-42";
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });

afterAll(async () => {
  try {
    await sql`delete from auth.users where email = ${email}`;
    await sql`delete from auth.users where email = ${duplicateEmail}`;
  } finally {
    await sql.end();
  }
});

function submit(path: string, address = email) {
  return fetch(new URL(path, baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: address, password, returnTo: "/checkout" }),
  });
}

test("A1 shows a clear error for a previously registered email", async () => {
  const registration = await submit("/api/auth/sign-up", duplicateEmail);
  expect(registration.status).toBe(202);

  const duplicate = await submit("/api/auth/sign-up", duplicateEmail.toUpperCase());
  expect(duplicate.status).toBe(400);
  expect(await duplicate.json()).toEqual({
    error: "An account with this email already exists. Please sign in.",
  });
});

test("A1 rejects an invalid email confirmation link", async () => {
  const response = await fetch(new URL("/api/auth/confirm?token_hash=invalid", baseUrl), {
    redirect: "manual",
  });
  expect(response.status).toBe(400);
  expect(await response.text()).toContain("Invalid or expired confirmation link.");
});

test("A1 registers, requires email confirmation, and carries checkout through sign-in", async () => {
  const registration = await submit("/api/auth/sign-up");
  expect(registration.status).toBe(202);
  expect(await registration.json()).toEqual({ message: "Check your email to confirm your account." });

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
