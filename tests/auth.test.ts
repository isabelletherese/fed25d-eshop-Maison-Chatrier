import { expect, test } from "vitest";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

function signIn(email: string, password: string, returnTo?: string) {
  return fetch(new URL("/api/auth/sign-in", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnTo }),
  });
}

test("A2 rejects incorrect credentials with a clear message", async () => {
  const response = await signIn(process.env.TEST_USER_EMAIL!, "incorrect-password");
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Incorrect email or password." });
});

test("A2 prompts shoppers with an unregistered email to create an account", async () => {
  const email = `test-unregistered-${crypto.randomUUID()}@example.com`;
  const response = await signIn(email, "incorrect-password");
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    error: "No account found with this email. Please create an account.",
  });
});

test("A2 requires a valid session to sign out", async () => {
  const endpoint = new URL("/api/auth/sign-out", baseUrl);
  const anonymous = await fetch(endpoint, { method: "POST" });
  expect(anonymous.status).toBe(401);

  const staleSession = await fetch(endpoint, {
    method: "POST",
    headers: { Cookie: "maison-session=invalid" },
  });
  expect(staleSession.status).toBe(401);
  expect(staleSession.headers.get("set-cookie")).toMatch(/maison-session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/i);
});

test("A2 preserves checkout on sign-in and clears the browser session on sign-out", async () => {
  const response = await signIn(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!, "/checkout");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ returnTo: "/checkout" });

  const session = response.headers.get("set-cookie");
  expect(session).toContain("HttpOnly");
  const cookie = session!.split(";")[0];
  const account = await fetch(new URL("/sign-in?returnTo=/checkout", baseUrl), {
    headers: { Cookie: cookie },
  });
  expect(account.status).toBe(200);
  expect(await account.text()).toContain("Continue to checkout");

  const signedOut = await fetch(new URL("/api/auth/sign-out", baseUrl), {
    method: "POST",
    headers: { Cookie: cookie },
  });
  expect(signedOut.status).toBe(204);
  expect(signedOut.headers.get("set-cookie")).toMatch(/maison-session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/i);
  const signedOutPage = await fetch(new URL("/sign-in", baseUrl));
  expect(signedOutPage.status).toBe(200);
  expect(await signedOutPage.text()).toContain(">Sign in</h1>");
});

test("A3 sends standard sign-in to My account", async () => {
  const response = await signIn(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ returnTo: "/account" });
});

test("O7 offers account creation through the checkout sign-in link", async () => {
  const checkout = await fetch(new URL("/checkout", baseUrl));
  expect(checkout.status).toBe(200);
  const link = (await checkout.text()).match(/href="(\/sign-in\?returnTo=\/checkout)"[^>]*>Sign in or create an account<\/a>/)?.[1];
  expect(link).toBeDefined();
  const signInPage = await fetch(new URL(link!, baseUrl));
  expect(signInPage.status).toBe(200);
  const registrationLink = (await signInPage.text()).match(/href="(\/sign-up\?[^"]+)"[^>]*>\s*Create an account\s*<\/a>/)?.[1];
  expect(registrationLink).toBeDefined();
  expect(new URL(registrationLink!, baseUrl).searchParams.get("returnTo")).toBe("/checkout");
});
