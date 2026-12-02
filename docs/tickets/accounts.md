## 04: Sign in and out

**Owner:** Accounts **User stories:** A2 **Blocked by:** 01

### What to build

Let shoppers sign in and out and give Orders a shared way to identify the signed-in shopper. Carry the checkout destination through sign-in. Verify the session and return destination here. Ticket 10 covers the full checkout and My orders flows.

### Acceptance criteria

- [x] Open sign-in with checkout as the return destination. Sign in and confirm the browser opens checkout and keeps the bag intact.
- [x] Enter incorrect credentials and see a clear error.
- [ ] Try to sign in with an unregistered email address and see “No account found with this email. Please create an account.”
- [x] Sign in and see **My account**. Select **Sign out** and see the sign-in form again.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

The sign-out regression test first received `204` without a valid session. After the fix, it passed with `401` for missing and invalid sessions.

```text
npm test       4 test files passed, 10 tests passed
npm run build  Turbopack compiled successfully, TypeScript passed, 10 pages generated
npm run lint   ESLint exited with code 0
```

In the browser, open `/sign-in`, submit incorrect credentials, and check the error message. Sign in with the test account, select **Sign out**, and check that the sign-in form returns. With items in the bag, open `/sign-in?returnTo=/checkout`, sign in, and check that the browser opens `/checkout` and retains the bag.

## 05: Register and confirm an email

**Owner:** Accounts **User stories:** A1 **Blocked by:** 04

### What to build

Let visitors register, confirm their email, and sign in. Preserve the checkout destination when registration starts there.

### Acceptance criteria

- [x] Register and see a prompt to check email. Confirm the address using the email link, then sign in with the registered credentials.
- [x] Try to sign in before confirming the email and see a message to confirm it first.
- [x] Try to register with an email address that is already registered and see “An account with this email already exists. Please sign in.”
- [x] Start registration with checkout as the return destination and verify the confirmation flow preserves it.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Supabase setup and browser check

Enable **Confirm email** in Supabase Auth. In **URL Configuration**, allow the application's `/api/auth/confirm` URL, such as `http://localhost:3000/api/auth/confirm` for local development. Set the **Confirm signup** email template to use the callback URL and token hash:

```html
<p>
  <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}"
    >Confirm your email</a
  >
</p>
```

The app sends the callback URL with a `returnTo` query parameter. Use a test SMTP service that accepts messages for the integration tests' `test-…@example.com` addresses. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [testing Auth flows](https://supabase.com/docs/guides/auth/testing-auth-flows).

In the browser, open `/sign-in?returnTo=/checkout` and select **Create an account**. Register with an inbox you can open and check for the email prompt. Try to sign in before opening the email and check for the confirmation message. Open the email link, check that sign-in still carries the checkout destination, then sign in and confirm the browser opens `/checkout`.

## 10: Verify sign-in from checkout and sign-out from My orders

**Owner:** Accounts **User stories:** A2 **Blocked by:** 08, 09

### What to build

Verify that the sign-in and sign-out flows from ticket 04 work with the checkout and My orders pages delivered by Orders.

### Acceptance criteria

- [x] Open checkout while signed out, sign in, and return to checkout with the bag intact.
- [x] Sign out and open My orders. Sign-in is required.

### Done when

- [x] Verify both flows by hand in the browser, and confirm the tests and build pass.
- [ ] Verify the signed-out redirects through the checkout and My orders page URLs in Vitest. Observe the test fail when the covered behavior is temporarily broken, then restore it and verify it passes.

## Other checks (make a ticket of this before working on it)

Sign in from /sign-in:
[x]Sign in with unregistered email -> No account found with this email. Please create an account.
[x]Sign in with Incorrect email or password. -> Incorrect email or password
[ ] Inkludera ett @ i e-postadressen (ändra alert till engelska)

Create account from /sign-up:
[x]Create with already registered email -> An account with this email already exists. Please sign in.
[ ]Create new account. Check when limit for confirm emails are restored that the link works.
[ ]Inkludera ett @ i e-postadressen (ändra alert till engelska)

Create account from /sign-in?returnTo=/checkout:
[x] Sign in with existing account
[ ] Check that return to checkout works even if you create a new account.

[ ] Supabase setup and browser check

Enable **Confirm email** in Supabase Auth. In **URL Configuration**, allow the application's `/api/auth/confirm` URL, such as `http://localhost:3000/api/auth/confirm` for local development. Set the **Confirm signup** email template to use the callback URL and token hash:

```html
<p>
  <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}"
    >Confirm your email</a
  >
</p>
```

The app sends the callback URL with a `returnTo` query parameter. Use a test SMTP service that accepts messages for the integration tests' `test-…@example.com` addresses. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [testing Auth flows](https://supabase.com/docs/guides/auth/testing-auth-flows).

In the browser, open `/sign-in?returnTo=/checkout` and select **Create an account**. Register with an inbox you can open and check for the email prompt. Try to sign in before opening the email and check for the confirmation message. Open the email link, check that sign-in still carries the checkout destination, then sign in and confirm the browser opens `/checkout`.
