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

## 12: View My account

**Owner:** Accounts **User stories:** A3 **Blocked by:** 04, 09

### What to build

Give signed-in shoppers a private account overview based on the My account mockup. Show the account email, available delivery details from the latest own order, and a preview of recent purchases. Use the existing order history rules for ownership, totals, and statuses. The profile, address book, and wishlist controls are deferred. Keep the contact and care sections as text until their destinations exist.

### Acceptance criteria

- [x] Select **Account** in the header or sign in normally and arrive at `/account`. Signing in from checkout still returns to `/checkout`.
- [x] Open `/account` signed out and land on `/sign-in`. Select **Sign out** from My account and verify that visiting `/account` again requires sign-in.
- [x] Open **Your profile** and see the account email. If available, see the name and phone labelled as details from the latest own order and its delivery address under **Last shipping address**.
- [ ] Open My account with no orders and see **Welcome back.**, **No shipping address yet.**, and an empty **Previous purchases** section.
- [x] Open **Previous purchases** and see up to two own orders, newest first, with product photos, names, item counts, order numbers, dates, current demo statuses, and totals in SEK.
- [x] Select **View order** to open its confirmation. Select **My orders** or **View all orders** to open the full history.
- [x] Compare the page with the My account mockup. On desktop, see the account sidebar and two profile cards side by side. On mobile, see the menu above the content and the cards stacked. The page uses the shared storefront header and footer and shows the contact and care sections as text.

### Done when

- [ ] Every criterion passes by hand in the browser. Compare the desktop and mobile layouts against the mockup and document the agreed deviations.
- [ ] Vitest checks access to `/account`, the empty state, the two latest own orders, and both sign-in destinations. Observe a test fail with the covered behavior temporarily broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification notes

- The account page uses the shared storefront header and footer. The overview keeps the sidebar and two profile cards from the mockup. On mobile, the menu comes before the profile, and the cards stack.
- The sidebar shows Personal details, Address book, and Wishlist as unavailable controls. Both profile cards show an unavailable Edit control. Manage your details remains deferred. Contact and care remain text. The shipping card is titled **Last shipping address** and the purchases use stored order IDs, current demo statuses, and SEK totals.
- To check in the browser, select **Account** while signed out, then sign in and confirm the account page opens. Use a shopper with no orders to check the welcome and empty sections. With orders, compare the account email and latest delivery details, open **View order**, and check both history links. Resize to mobile, then sign out and revisit `/account`. Start sign-in from checkout and confirm it returns to `/checkout`.

The first failure is confirmed. Supabase returns HTTP 429 over_email_send_rate_limit when the test tries to create a fresh shopper. The sign-up route returns that to the test as HTTP 400, so the test stops before it reaches /account.

No code changed. The empty-account check is still pending. We can rerun it once the email limit resets.

## 13: View and update personal details

**Owner:** Accounts **User stories:** A4 **Blocked by:** 12

### What to build

Give signed-in shoppers a private **Personal details** page. Show their current account email and let them save a name and optional phone number. Until they save a profile, use available name and phone details from their latest own order. Show saved changes on **My account** and preserve the original order details.

### Acceptance criteria

- [x] Select **Personal details** in the account menu or **Edit** on the personal details card. Both open `/account/personal-details`. Open the URL signed out and land on `/sign-in`.
- [ ] See the current account email and saved name and phone. Before saving a profile, see name and phone prefilled from the latest own order when available, or blank when there are no orders.
- [x] Edit the name or phone and select **Save changes**. See a success message and the updated values after reloading the page and opening **My account**. Clear the phone and verify that both pages keep it empty after saving.
- [x] Submit a blank name. See an error at the name field, keep the entered values, and verify that the saved profile did not change.
- [x] On desktop, see the form beside the shared account menu. On mobile, see it below the menu. **Personal details** is active, and the storefront header and footer are visible.

### Done when

- [ ] Verify every criterion by hand, including the desktop and mobile layouts.
- [ ] In Vitest, verify signed-out access, prefilled and blank fields, saving and clearing the phone through `PATCH /api/account/personal-details`, and the blank-name error. Fetch both account pages to confirm the saved values and check that the original order details are preserved. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.


### Verification notes

- Sign in, open **Personal details** from the account menu and from **Edit** on the profile card. Save a name and phone number, reload, and compare with **My account**. Clear the phone and confirm it stays empty. Submit a blank name and check that the form keeps the phone value and shows an error at **Full name**.
- Chrome verified both links, signed-out access, prefill from a test order, saving, clearing the phone, field feedback, and the unchanged order. The form sat beside the menu at 1440 px and below it at 390 px.
- The access integration test failed with a temporary HTTP 403 and passed after HTTP 401 was restored. The profile integration test stops during test account registration with HTTP 400, so the no-orders case remains open. The full suite reported 24 passed and 5 failed. Lint and the Turbopack production build passed.

## 14: Change account email

**Owner:** Accounts **User stories:** A5 **Blocked by:** 05, 13

### What to build

Add a separate email change form to **Personal details**. Show that a requested change is pending while the current address remains active. After the shopper completes the Supabase email confirmation, they can sign in with the new address and see it on both account pages.

### Acceptance criteria

- [ ] Request a change in the separate email form on **Personal details**. See that the change is pending and that the current email is still displayed.
- [ ] Complete the email confirmation, then sign in with the new address. See it on **Personal details** and **My account**.
- [ ] Request an address that is already in use. See a clear error and verify that the current address stays the same.

### Done when

- [ ] Verify every criterion by hand, including the email confirmation and sign-in with the new address.
- [ ] In Vitest, use a test-created shopper to verify that `POST /api/account/email-change` accepts a change request, that the pages still show the current address before confirmation, and that a request for an address already in use is rejected. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.


### Supabase setup and browser check

Allow the application's `/api/auth/confirm` URL in Supabase Auth URL Configuration, as in ticket 05. Set the **Change email address** template to use the callback and token hash. The email change request includes `type=email_change` in the callback URL.

```html
<p><a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}">Confirm email change</a></p>
```

With **Secure email change** enabled, open the links sent to both addresses. The first link prompts you to check the other inbox. The final confirmation opens sign-in. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [Supabase email update](https://supabase.com/docs/reference/javascript/auth-updateuser).

Use a disposable shopper with inboxes you can access. Open **Personal details**, request a change, and reload to check the pending message and original address. Complete the confirmation, sign in with the new address, and check both account pages. Also request an address in use and check the error and unchanged address.

Chrome verified the separate form, the current address, and rejection of an address in use at mobile width. The sign-in requirement failed with a temporary HTTP 403 and passed with HTTP 401 restored. The invalid confirmation test passed. The full email change test stopped during test account registration with HTTP 400. The live template has not been configured or verified in this run. Follow up in ticket 15.

## 15: Verify account flows after Supabase email sending resumes

**Owner:** Accounts **User stories:** A1, A3, A4, A5, O4 **Blocked by:** 14 for the email change checks only

### What to build

Run the account checks that depend on Supabase sending confirmation emails or on creating a new confirmed shopper. Start with tickets 05, 12, and 13 as soon as the test project accepts new sign-ups again. Run the email change checks after ticket 14 is implemented. Use an inbox you can open for the browser checks and follow the Supabase test setup in ticket 05.

### Acceptance criteria

- [ ] **05 · Registration in the browser.** Register from `/sign-up` and see the prompt to check email. Try signing in before confirmation and see the confirmation reminder. Open the received link and sign in with the new account.
- [ ] **05 · Return to checkout in the browser.** With an item in the bag, start registration from `/sign-in?returnTo=/checkout` using another fresh address. Open the confirmation link, sign in, and verify that checkout opens with the bag intact.
- [ ] **05 · Registration in Vitest.** In `tests/registration.test.ts`, rerun the duplicate registration test and the test for confirmation and checkout return. Verify that both pass the initial account creation step and reach their assertions.
- [ ] **12 · No orders.** With a newly confirmed shopper who has no orders or saved profile, open `/account` and verify **Welcome back.**, **No shipping address yet.**, and empty **Previous purchases**. Open `/orders` and verify the empty history. Rerun the new-shopper test in `tests/order-history.test.ts`.
- [ ] **13 · Personal details.** Before placing an order or saving a profile, verify that `/account/personal-details` shows the account email and blank name and phone fields. Rerun the profile test in `tests/personal-details.test.ts` and verify order prefill, saving, the blank-name error, clearing the phone, and preservation of the order details.
- [ ] **14 · Email change after implementation.** In the browser, request a change, verify that the current address stays visible while confirmation is pending, then complete confirmation and sign in with the new address. Verify it on both account pages. Run the ticket 14 integration tests for request acceptance, the unchanged address before confirmation, and rejection of an address already in use.

### Done when

- [ ] Record the browser and Vitest results against tickets 05, 12, 13, and 14. Update the original checkboxes when their full criteria are verified.
- [ ] Run `npm test`, `npm run build`, and `npm run lint`. Record the results, including any remaining failures and the ticket they belong to. The known catalogue image assertion is tracked separately from these account checks.
