## 04: Sign in and out

**Owner:** Accounts **User stories:** A2 **Blocked by:** 01

### What to build

Let shoppers sign in and out and give Orders a shared way to identify the signed-in shopper. Carry the checkout destination through sign-in. Verify the session and return destination here. Ticket 10 covers the full checkout and My orders flows.

### Acceptance criteria

- [x] Open sign-in with checkout as the return destination. Sign in and confirm the browser opens checkout and keeps the bag intact.
- [x] Enter incorrect credentials and see a clear error.
- [x] Try to sign in with an unregistered email address and see “No account found with this email. Please create an account.”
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

The app sends the callback URL with a `returnTo` query parameter. For manual checks, use a group member's email address accepted by Supabase Auth. Use existing Auth users to check sign-in. To check registration and confirmation, use an address that has yet to be registered in the project. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [testing Auth flows](https://supabase.com/docs/guides/auth/testing-auth-flows).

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
- [x] Verify the signed-out redirects through the checkout and My orders page URLs in Vitest. Observe the test fail when the covered behavior is temporarily broken, then restore it and verify it passes.

## Other checks (make a ticket of this before working on it)

Sign in from /sign-in:
[x]Sign in with unregistered email -> No account found with this email. Please create an account.
[x]Sign in with Incorrect email or password. -> Incorrect email or password

Create account from /sign-up:
[x]Create with already registered email -> An account with this email already exists. Please sign in.

Create account from /sign-in?returnTo=/checkout:
[x] Sign in with existing account
[x] Check that return to checkout works even if you create a new account.

[x] Supabase setup and browser check

Enable **Confirm email** in Supabase Auth. In **URL Configuration**, allow the application's `/api/auth/confirm` URL, such as `http://localhost:3000/api/auth/confirm` for local development. Set the **Confirm signup** email template to use the callback URL and token hash:

```html
<p>
  <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}"
    >Confirm your email</a
  >
</p>
```

Follow ticket 05 for the choice of email address and the confirmation check.

In the browser, open `/sign-in?returnTo=/checkout` and select **Create an account**. Register with an inbox you can open and check for the email prompt. Try to sign in before opening the email and check for the confirmation message. Open the email link, check that sign-in still carries the checkout destination, then sign in and confirm the browser opens `/checkout`.

## 12: View My account

**Owner:** Accounts **User stories:** A3 **Blocked by:** 04, 09

### What to build

Give signed-in shoppers a private account overview based on the My account mockup. Show the account email, available delivery details from the latest own order, and a preview of recent purchases. Use the existing order history rules for ownership, totals, and statuses. The profile and address book controls are deferred. Keep the contact and care sections as text until their destinations exist.

### Acceptance criteria

- [x] Select **Account** in the header or sign in normally and arrive at `/account`. Signing in from checkout still returns to `/checkout`.
- [x] Open `/account` signed out and land on `/sign-in`. Select **Sign out** from My account and verify that visiting `/account` again requires sign-in.
- [x] Open **Your profile** and see the account email. If available, see the name and phone labelled as details from the latest own order and its delivery address under **Last shipping address**.
- [x] Open My account with no orders and see **Welcome back.**, **No shipping address yet.**, and an empty **Previous purchases** section.
- [x] Open **Previous purchases** and see up to two own orders, newest first, with product photos, names, item counts, order numbers, dates, current demo statuses, and totals in SEK.
- [x] Select **View order** to open its confirmation. Select **My orders** or **View all orders** to open the full history.

### Done when

- [x] Every criterion passes by hand in the browser. Compare the desktop and mobile layouts against the mockup and document the agreed deviations.
- [x] Vitest checks access to `/account`, the empty state, the two latest own orders, and both sign-in destinations. Observe a test fail with the covered behavior temporarily broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification notes

- The account page uses the shared storefront header and footer. The overview keeps the sidebar and two profile cards from the mockup. On mobile, the menu comes before the profile, and the cards stack.
- The sidebar shows Personal details and Address book as unavailable controls. Both profile cards show an unavailable Edit control. Manage your details remains deferred. Contact and care remain text. The shipping card is titled **Last shipping address** and the purchases use stored order IDs, current demo statuses, and SEK totals.
- To check in the browser, select **Account** while signed out, then sign in and confirm the account page opens. Use a shopper with no orders to check the welcome and empty sections. With orders, compare the account email and latest delivery details, open **View order**, and check both history links. Resize to mobile, then sign out and revisit `/account`. Start sign-in from checkout and confirm it returns to `/checkout`.

- `npm test -- --maxWorkers=1` against the running dev server reported 34 passed, 9 failed, and 20 skipped. All tests in `tests/order-history.test.ts` and `tests/auth.test.ts` passed, including the empty-account check that previously hit Supabase's email rate limit. Failures covered registration, email change, product availability, and order resend. The collection and Stripe order suites reported missing test configuration for the isolated Algolia index and Stripe test port.
- `npm run lint` passed. `npm run build` failed when Turbopack tried to bind a local worker port and received `Operation not permitted`. `npm run build -- --webpack` compiled successfully, passed TypeScript, and generated 26 pages.
- The targeted test `A3 requires sign-in for My account` passed against localhost. Changing the signed-out redirect temporarily to `/` made the test fail on the `/sign-in` assertion. The test passed again after restoring `/sign-in`.
- Follow-up runs passed both invalid confirmation link checks for A1 and A5. All six A8 resend tests passed against an isolated dev server configured to use the local Resend stub. The full A1 registration and A5 email-change flows still need to run after the Supabase Auth email quota resets. Ticket 15 tracks those reruns. A passing full suite and a passing default build are still pending.

## 13: View and update personal details

**Owner:** Accounts **User stories:** A4 **Blocked by:** 12

### What to build

Give signed-in shoppers a private **Personal details** page. Show their current account email and let them save a name and optional phone number. Until they save a profile, use available name and phone details from their latest own order. Show saved changes on **My account** and preserve the original order details.

### Acceptance criteria

- [x] Select **Personal details** in the account menu or **Edit** on the personal details card. Both open `/account/personal-details`. Open the URL signed out and land on `/sign-in`.
- [x] See the current account email and saved name and phone. Before saving a profile, see name and phone prefilled from the latest own order when available, or blank when there are no orders.
- [x] Edit the name or phone and select **Save changes**. See a success message and the updated values after reloading the page and opening **My account**. Clear the phone and verify that both pages keep it empty after saving.
- [x] Submit a blank name. See an error at the name field, keep the entered values, and verify that the saved profile did not change.
- [x] On desktop, see the form beside the shared account menu. On mobile, see it below the menu. **Personal details** is active, and the storefront header and footer are visible.

### Done when

- [x] Verify every criterion by hand, including the desktop and mobile layouts.
- [x] In Vitest, verify signed-out access, prefilled and blank fields, saving and clearing the phone through `PATCH /api/account/personal-details`, and the blank-name error. Fetch both account pages to confirm the saved values and check that the original order details are preserved. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification notes

- Sign in, open **Personal details** from the account menu and from **Edit** on the profile card. Save a name and phone number, reload, and compare with **My account**. Clear the phone and confirm it stays empty. Submit a blank name and check that the form keeps the phone value and shows an error at **Full name**.
- Chrome verified both links, signed-out access, prefill from a test order, saving, clearing the phone, field feedback, and the unchanged order. The form sat beside the menu at 1440 px and below it at 390 px.
- The access integration test failed with a temporary HTTP 403 and passed after HTTP 401 was restored. The profile integration test stops during test account registration with HTTP 400, so the no-orders case remains open. The full suite reported 24 passed and 5 failed. Lint and the Turbopack production build passed.
- In the follow-up, the access test passed, failed on `expected 403 to be 401` after the temporary change, and passed again after restoration. The profile test still received HTTP 400 at signup before reaching the profile assertions. The broader Vitest run reported 29 passed, 5 failed, and 22 skipped. It excluded the deferred A1 and A5 email flows and the separately verified A8 suite. Lint passed. The default build hit the Turbopack worker-port restriction. The Webpack build passed TypeScript and generated 26 pages.

## 14: Change account email

**Owner:** Accounts **User stories:** A5 **Blocked by:** 05, 13

### What to build

Add a separate email change form to **Personal details**. Show that a requested change is pending while the current address remains active. After the shopper completes the Supabase email confirmation, they can sign in with the new address and see it on both account pages.

### Acceptance criteria

- [x] Request a change in the separate email form on **Personal details**. See that the change is pending and that the current email is still displayed.
- [x] Complete the email confirmation, then sign in with the new address. See it on **Personal details** and **My account**.
- [x] Request an address that is already in use. See a clear error and verify that the current address stays the same.

### Done when

- [x] Verify every criterion by hand, including the email confirmation and sign-in with the new address.
- [ ] In Vitest, use a test-created shopper to verify that `POST /api/account/email-change` accepts a change request, that the pages still show the current address before confirmation, and that a request for an address already in use is rejected. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Supabase setup and browser check

Allow the application's `/api/auth/confirm` URL in Supabase Auth URL Configuration, as in ticket 05. Set the **Change email address** template to use the callback and token hash. The email change request includes `type=email_change` in the callback URL.

```html
<p>
  <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}"
    >Confirm email change</a
  >
</p>
```

With **Secure email change** enabled, open the links sent to both addresses. The first link prompts you to check the other inbox. The final confirmation opens sign-in. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [Supabase email update](https://supabase.com/docs/reference/javascript/auth-updateuser).

Use a disposable shopper with inboxes you can access. Open **Personal details**, request a change, and reload to check the pending message and original address. Complete the confirmation, sign in with the new address, and check both account pages. Also request an address in use and check the error and unchanged address.

Chrome verified the separate form, the current address, and rejection of an address in use at mobile width. The sign-in requirement failed with a temporary HTTP 403 and passed with HTTP 401 restored. The invalid confirmation test passed. The full email change test stopped during test account registration with HTTP 400. A later targeted run passed all three A5 integration tests. The owner confirmed the browser flow through email confirmation and sign-in with the new address.

## 15: Verify account flows after Supabase email sending resumes

**Owner:** Accounts **User stories:** A1, A3, A4, A5, A6, O4 **Blocked by:** 14 for the email change checks only

### What to build

Run the account checks that depend on Supabase sending confirmation emails or on creating a new confirmed shopper. Start with tickets 05, 12, and 13 as soon as the test project accepts new sign-ups again. Run the email change checks after ticket 14 is implemented. Use an inbox you can open for the browser checks and follow the Supabase test setup in ticket 05.

### Acceptance criteria

- [x] **05 · Registration in the browser.** Register from `/sign-up` and see the prompt to check email. Try signing in before confirmation and see the confirmation reminder. Open the received link and sign in with the new account.
- [x] **05 · Return to checkout in the browser.** With an item in the bag, start registration from `/sign-in?returnTo=/checkout` using another fresh address. Open the confirmation link, sign in, and verify that checkout opens with the bag intact.
- [x] **05 · Registration in Vitest.** After the Supabase Auth email quota resets, run `npm test -- tests/registration.test.ts` with `TEST_REGISTRATION_EMAIL` set. Verify duplicate registration, HTTP 401 before confirmation, and checkout return after confirmation using the same new account.
- [x] **12 · No orders.** With a newly confirmed shopper who has no orders or saved profile, open `/account` and verify **Welcome back.**, **No shipping address yet.**, and empty **Previous purchases**. Open `/orders` and verify the empty history. Rerun the new-shopper test in `tests/order-history.test.ts`.
- [x] **13 · Personal details in the browser.** Before placing an order or saving a profile, verify that `/account/personal-details` shows the account email and blank name and phone fields.
- [x] **13 · Profile in Vitest.** When Supabase accepts new test registrations again, run `npm test -- tests/personal-details.test.ts`. Verify blank fields before the first order, prefill from the latest own order, saved values on both account pages, rejection of a blank name without changing the saved values, clearing the phone, and preservation of the original order details.
- [x] **14 · Email change after implementation.** In the browser, request a change, verify that the current address stays visible while confirmation is pending, then complete confirmation and sign in with the new address. Verify it on both account pages. Run the ticket 14 integration tests for request acceptance, the unchanged address before confirmation, and rejection of an address already in use.
- [x] **14 · Email change in Vitest.** Once the Supabase Auth email quota has room for registration and the change emails, run `npm test -- tests/email-change.test.ts` with `TEST_REGISTRATION_EMAIL` and `TEST_EMAIL_CHANGE_EMAIL` set to distinct unused addresses. Verify that the current address stays visible until confirmation and that sign-in works with the new address afterward.
- [x] **17 · Address ownership.** Once Supabase accepts new sign-ups again, rerun the two-shopper test in `tests/address-book.test.ts`. After the second test shopper is registered and confirmed, verify their address book omits the first shopper's address and both edit and delete return HTTP 404. Verify the first shopper still sees the address.

### Done when

- [ ] Record the browser and Vitest results against tickets 05, 12, 13, 14, and 17. Update the original checkboxes when their full criteria are verified.
- [ ] Run `npm test`, `npm run build`, and `npm run lint`. Record the results, including any remaining failures and the ticket they belong to. The known catalogue image assertion is tracked separately from these account checks.
- [ ] **16 and 17 · Full-suite follow-up.** After the email-dependent checks pass, use the passing full `npm test` result to close the test-suite verification item in both tickets. The three address-book tests using the existing shopper already passed. The catalogue image failure is tracked separately.

### Verification notes

- The separate localhost runs passed A1 registration and all three A5 email-change tests. Earlier runs also passed the empty-account, profile, and two-shopper address ownership checks. The owner confirmed the browser checks for registration, checkout return with the bag intact, empty account and profile fields, and email change using the confirmation emails.
- On December 10, `npm test -- --maxWorkers=1` used an isolated dev server with local Stripe, Resend, and stock-sync stubs and a fresh Algolia test index. Vitest reported 42 passed, 8 failed, and 12 skipped. All six A8 tests and seven of eight Orders tests passed. Seven failures received HTTP 400 during test-account signup, and the product availability assertion also failed. The collection index rebuild and teardown timed out. The optional paid-stock suite was skipped.
- `npm run lint` passed. The default `npm run build` failed when Turbopack could not bind a local worker port. `npm run build -- --webpack` passed TypeScript and generated 26 pages.

## 16: Open the address book and add a shipping address

**Owner:** Accounts **User stories:** A6 **Blocked by:** 13

### What to build

Give signed-in shoppers a private **Address book** where they can see their saved shipping addresses from around the world and add a new one. Keep the latest order's delivery address on **My account**. Use the shared account menu and show saved addresses newest first.

### Acceptance criteria

- [x] Select **Address book** in the account menu or **Edit** on the **Last shipping address** card to open `/account/address-book`. Open the URL signed out and land on `/sign-in`.
- [x] With no saved addresses, see **No saved addresses yet** and **Add address**, even if **Last shipping address** shows a previous delivery address.
- [x] Select **Add address**, choose a country or territory, and enter a recipient name, street address, and city. Save with the phone field blank. See a confirmation and the new card with its country at the top of the list.
- [x] Save a Swedish address using either `123 45` or `12345`. Save an address outside Sweden with a postcode containing letters and spaces, and another without a postcode. Save a region when applicable and see it on the card.
- [x] Submit the form with a missing required field or an invalid Swedish postcode. See an error beside the relevant field and verify that the entered values remain available to correct.
- [x] See the account menu beside the address book on desktop and above it on mobile, with **Address book** marked active.

### Done when

- [x] Verify every criterion by hand, including both entry links and the desktop and mobile layouts.
- [x] In Vitest, verify signed-out access and the empty state by fetching the page. Use `POST /api/account/addresses` to verify Swedish and international postcode formats, optional region and phone, and field validation. Fetch the page to confirm that the newest test address appears first. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [ ] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification notes

- Sign in and open **Address book** from the account menu and from **Edit** on the **Last shipping address** card. Check the empty state with a test account that has no saved addresses. Add two addresses using `123 45` and `12345`, leave the phone blank, and see the newest card first. Submit an invalid postcode and a missing name to check the field errors and retained values.
- Chrome verified both links, signed-out access, the empty state, validation and retained values, both postcode formats, and newest-first ordering. The account menu appeared beside the content at 1440 px and above it at 390 px.
- Both address-book integration tests passed. The save test failed with HTTP 400 when spaced postcodes were temporarily rejected and passed after restoring the rule. The full suite reported 31 passed and 6 known failures involving test-account registration and the catalogue image. Lint and the Turbopack build passed.

- The international address update was checked in Chrome on desktop and mobile with Swedish, UK, and Hong Kong addresses. Both Vitest address tests passed after the migration, as did lint and the build. Existing address books can apply `db/16-international-addresses.sql` to keep Swedish addresses and enable country and region fields.
- In the follow-up, all five address-book tests passed, including both ticket 16 tests. The broader Vitest run reported 33 passed, 1 failed, and 22 skipped. It excluded the deferred A1 and A5 email flows and the separately verified A8 suite. The product availability assertion failed, and the collection and Stripe order suites lacked their required test settings. `npm run lint` passed. The default build hit the Turbopack worker-port restriction. `npm run build -- --webpack` passed TypeScript and generated 26 pages.
- To repeat the browser check for international addresses, add a UK address with an alphanumeric postcode and a Hong Kong address with no postcode. Leave the phone blank, add a region where applicable, and check that the card shows the saved country and region. Compare the menu position on desktop and mobile.

## 17: Edit and delete saved shipping addresses

**Owner:** Accounts **User stories:** A6 **Blocked by:** 16

### What to build

Let signed-in shoppers edit and delete their own saved addresses from **Address book**. Start editing with the saved values, including country and region, and allow the shopper to cancel without saving. Ask for confirmation before deleting an address. Preserve previous order delivery details.

### Acceptance criteria

- [x] Select **Edit ↗** at the top right of a saved address card and see its current values. Select **Cancel** and see the original card. Reopen the form, save a change, and see a confirmation and the updated card in the same position.
- [x] Submit the form with a missing required field or an invalid Swedish postcode. See an error beside the relevant field and verify that the entered values remain available to correct.
- [x] Open **Edit**, select **Delete**, and cancel the confirmation to return to the edit form with the address intact. Confirm deletion and see it removed. Delete the last saved address and see the empty state again.
- [x] After changing or deleting a saved address, verify that **Last shipping address** still show the original delivery details.

### Done when

- [x] Verify every criterion by hand, including cancelling both edit and delete.
- [x] In Vitest, use `PATCH /api/account/addresses/[id]` and `DELETE /api/account/addresses/[id]` with test-created addresses. Verify updates to Swedish and international addresses, invalid fields, and deletion, and check that another shopper cannot edit or delete the addresses. Fetch the address book and test order to verify list order, the empty state, and the original delivery details. Observe a test fail with the covered behavior broken, then restore it and verify it passes.
- [x] Record passing results for `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification notes

- Chrome verified the desktop and mobile layouts, prefilled country and region, edit and delete cancellation, postcode validation, and stable card ordering. Ticket 18, scenario 6 also verified that **Last shipping address** retained the original order address after editing and deleting saved addresses. Checking the shipping address on the order confirmation depends on Orders displaying it there.
- All three targeted Vitest tests passed. They covered newest-first ordering, Swedish address edits, field validation, deletion, and the original delivery details stored with the order. The empty-state assertion runs when the test shopper starts without saved addresses. Both `PATCH` and `DELETE` returned HTTP 404 for another shopper's address. The edit test failed when a successful `PATCH` temporarily returned HTTP 201 and passed after HTTP 200 was restored.
- Ticket 30 limits the address book to Swedish addresses. The current integration test expects HTTP 400 when an edit specifies a non-Swedish country.

## 22: Send a confirmation from a paid order

**Owner:** Accounts **User stories:** A7 **Blocked by:** 18

### What to build

Expose an Accounts operation that accepts an order ID after commit. Read the stored contact address and purchase snapshot from Postgres. Use fetch in the server email adapter with a timeout and Zod validation at external boundaries. Report accepted, failed, or uncertain to Orders.

### Acceptance criteria

- [x] A paid guest order uses the checkout contact address saved on that order. A paid signed-in order uses its saved account address even after a profile email change.
- [x] The email includes the order number, products, sizes, quantities, and paid SEK total after any saved discount.
- [x] Record the attempt and update the order’s last successful send time only after Resend accepts it. An unpaid order sends nothing.

### Done when

- [x] **Vitest against the dev server.** Use test-created paid guest and account orders from the dev database and invoke the same Accounts operation the webhook will call. Capture sends in a local Resend test server and assert two distinct saved addresses, line items, discounted total, and recorded outcome. Verify the webhook delivery itself in ticket 29.
- [x] **Manual verification.** Inspect both captured messages against their seeded orders, then simulate a provider failure and check the recorded outcome. Use the test server for these checks.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification notes

- [x] Applied `db/22-order-email.sql` to the dev database. The test invokes `sendPaidOrderConfirmation` directly against that database, with a local HTTP server standing in for Resend.
- The targeted rerun `npm test -- tests/order-email.test.ts` passed all three tests. The stub captured separate saved guest and account recipients, line items, and the discounted total of SEK 150.00. The tests verified accepted, rejected, and uncertain outcomes in the dev database. Stripe webhook delivery remains covered by ticket 29.
- [x] With the discount temporarily removed, the receipt test reported 200,00 SEK instead of 150,00 SEK. All three ticket tests passed after restoring the discount.
- [x] Manually compared the two captured messages with their seeded orders. Each had its own saved recipient and order number, the saved product name, size M, quantity 2, and the 150,00 SEK paid total. A simulated HTTP 422 recorded `failed` and left the successful send time blank.
- To repeat the manual check, run `npm test -- tests/order-email.test.ts` with a debugger breakpoint in the local test server's request callback. Inspect the captured guest and account payloads, then check the recorded outcome after the HTTP 422 response. The ticket has no browser UI. The webhook purchase flow is verified in ticket 29.
- [x] `npm test` reported 33 passed and 9 failed. All three A7 tests passed. The failures were in existing account registration and confirmation scenarios and a collection image assertion.
- [x] `npm run lint` and TypeScript passed. `npm run build` compiled and generated 24 pages with a temporary Turbopack worker-thread setting after the default build failed to bind a local port.

## 23: Resend a paid order confirmation

**Owner:** Accounts **User stories:** A8 **Blocked by:** 22

### What to build

Add Send again beside View order for a signed-in shopper’s own paid orders. An atomic, time-limited claim allows one active email attempt per order. Use the stored successful send time for the minute limit, including automatic sends.

### Acceptance criteria

- [x] An owner can resend a paid order and sees confirmation after acceptance. A guest, another shopper, or the owner of an unpaid order cannot trigger an email.
- [x] Two concurrent requests produce one provider call and an in-progress response. Within one minute of a successful send, the customer sees the remaining wait.
- [x] A timeout shows that the send could not be confirmed. Retry within the provider’s 24-hour window with the same key and payload, including an uncertain automatic send. A fresh allowed attempt gets a unique key after a confirmed failure, the end of the reuse window, or expiry of the cooldown following success, as applicable.

### Done when

- [x] **Vitest against the dev server.** Use the resend handler and local test server with paid and unpaid test orders. Cover ownership, guest access, a held concurrent call, cooldown, accepted-but-timed-out delivery, same-key retry, and a fresh key for a new allowed attempt.
- [x] **Manual verification.** Open My orders in two tabs, check button eligibility and feedback, and compare the results with captured sends.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification notes

- To repeat the browser check, use a local Resend stub that briefly holds the first request before returning HTTP 200 with an email ID. Sign in as a test shopper and open **My orders** in two tabs. Check that the paid order offers **Send again** and the pending order shows **View order**. Click **Send again** in both tabs while the first request is held. Check that the stub captures one message to the saved order address, then try again after acceptance to see the remaining wait.
- Chrome verified the flow at 1440 px and 390 px. The first tab showed acceptance, the second showed that an email was already being sent, and another click showed the remaining wait. The order cards follow the account mockup, with **Send again** and its feedback added for A8.
- To run the integration tests, start the dev server with `RESEND_EMAIL_URL=http://127.0.0.1:43123/emails RESEND_API_KEY=test-resend-key RESEND_FROM_EMAIL=receipts@example.com npm run dev`. Run `npm test -- tests/order-resend.test.ts` in another terminal. Set `TEST_BASE_URL` if the dev server uses a different port.
- All six targeted A8 tests passed against an isolated dev server on port 3108 using the local Resend stub. They verified rejection for signed-out visitors, non-owners, and unpaid orders, concurrent sends, cooldown, a timeout after provider acceptance, retry with the original key and payload, and a fresh key for a new allowed attempt. Temporarily disabling cooldown made the test receive HTTP 200 instead of 429. The test passed after cooldown was restored.
- The earlier full suite reported 39 passed and 9 failed in account and collection tests. All A7 and A8 tests passed in that run. A separate full-suite run without the Resend stub configuration reported A8 failures. Lint passed, and the production build passed TypeScript and generated 24 pages with a temporary Turbopack worker-thread setting.
- Tickets 27 and 29 cover the Stripe webhook and actual email delivery. To repeat the checkout check, pay with Stripe in test mode, confirm the order shows **Paid**, and wait one minute after the automatic email. Open **My orders**, select **Send again**, and check delivery to the saved order address.

## 30: Restrict shipping to Sweden

**Owner:** Accounts **User stories:** O2, A6 **Blocked by:** nothing

### What to build

Allow guests and signed-in shoppers to place orders for delivery within Sweden. Show Sweden as the fixed delivery country at checkout and remove any worldwide shipping option or delivery claim shown in the storefront. Validate the delivery country before starting an order. Show Sweden as the fixed country when adding or editing a member address.

### Acceptance criteria

- [x] Checkout offers delivery within Sweden only. A request to `POST /api/orders` with a delivery country other than Sweden returns 400 and creates no order or payment session.
- [x] The address book shows only Swedish addresses. Its add and edit forms show Sweden as the fixed country. The address API returns 400 for non-Swedish addresses.
- [x] With a valid Swedish delivery address, continue from checkout to payment as a guest or signed-in shopper.

### Done when

- [x] **Vitest against the dev server.** Submit otherwise valid orders with Swedish and non-Swedish delivery countries through the existing order handler. Check that the Swedish order reaches payment and that the rejected request creates no order or payment session. Use isolated fixtures and clean them up in `afterAll`.
- [x] **Manual verification.** Compare checkout with the reference mockup on desktop and mobile, verify Sweden is the only delivery country, and continue to payment with a Swedish address. Document any approved visual deviations and elements deferred to other tickets.
- [ ] Observe the integration test fail with the country restriction temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and the browser check steps.

### Verification notes

- To repeat the browser check, open checkout on desktop and mobile, confirm that **Sweden** is the fixed delivery country, and continue to payment with a valid Swedish address. In **Address book**, open the add and edit forms and check that Sweden is fixed there as well.
- Chrome verified the fixed country field at 1440 px and 390 px in checkout and in the address book's Add address form. Checkout shows **Sweden** beside the postcode on desktop and below it on mobile. The approved difference from the checkout mockup is the fixed Sweden field in place of the France selector.
- The targeted order test passed against an isolated dev server and Stripe stub. An otherwise valid `FR` request returned HTTP 400, created zero orders and payment sessions, and left stock unchanged. The `SE` request returned HTTP 201 with a payment client secret and created exactly one session. Test orders and products are removed in `afterAll`.
- Before the country restriction, the order test received HTTP 201 for `FR`, and the address tests received HTTP 201 for a foreign create and HTTP 200 for a foreign edit. With the restriction in place, all three returned HTTP 400. The address tests also confirmed that a saved foreign fixture was hidden and that Swedish addresses could still be saved and edited.
- Lint passed after the targeted rerun. The earlier full suite reported 35 passed, 9 failed, and 5 skipped. All four order tests and all four address-book tests passed in that run, as did build and lint. The failures were in product availability, registration, email change, and order resend.

## 31: Choose a preferred shipping address in Address book

**Owner:** Accounts **User stories:** A9 **Blocked by:** 25, 30

### What to build

Put a preference checkbox on each saved Swedish address card. Let the signed-in shopper choose one preferred address or clear the preference. Use the preferred address to prefill the next checkout.

### Acceptance criteria

- [x] With exactly one saved Swedish address, see its **Preferred address** checkbox checked and disabled. Add a second Swedish address and see the first remain checked with its checkbox enabled. Reload to verify the choice is saved.
- [x] Check another address. It becomes preferred, the previous checkbox clears, and both addresses stay in the address book. With two or more addresses, uncheck the preferred address to clear the preference.
- [x] Open checkout with multiple Swedish addresses and see the preferred address prefilled and editable. Clear the preference or delete the preferred address and reopen checkout. When exactly one Swedish address remains, checkout prefills it. With zero or multiple addresses and no preference, the shipping address starts blank.
- [x] Request a preference change for an address belonging to another shopper. The API returns 404 and the saved preference stays the same.

### Done when

- [x] **Vitest against the dev server.** Use the address handler with test-created addresses to check choosing, switching, clearing, and rejection of a change to another shopper’s address. Fetch Address book and checkout to verify persistence and prefilling. Remove the fixtures in `afterAll`.
- [x] **Manual verification.** Check the checkbox on desktop and mobile within the existing Address book layout. Verify that only one address is checked at a time, that reload preserves the choice, and that checkout updates after the choice is cleared or the address is deleted. Compare the account and checkout layouts with the reference mockups and document the new control.
- [x] Observe an integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and the browser check steps.

### Verification

- The A9 test initially received HTTP 400 for a preference update. It passes after the change. All five address-book integration tests pass.
- Chrome verified the checkbox, switching, reload, clearing, and checkout prefill at 1440 px and 390 px. Deleting the preferred address restored the single-address fallback. The checkbox is a new control on the existing address cards. Checkout uses the existing shipping fields for the prefilled values.
- `npm test`: 36 passed, 9 failed, 5 skipped. The failures were in product availability, registration, email change, and order resend. `npm run build`, `npm run lint`, and `npx --no-install tsc --noEmit` passed.
- Apply `db/31-preferred-shipping-address.sql` before deploying this change to an existing database. The migration was applied to the configured dev and test database.
- The single-address test first failed because the checkbox was unchecked. After the fix, the five address-book tests passed. Chrome verified that the only address stays checked and locked, adding a second enables the checkbox, and deleting back to one locks it again. The full-suite totals, build, and lint results above also apply to this follow-up.
- The targeted A9 rerun against localhost passed. It verified choosing, switching, and clearing the preferred address, HTTP 404 when another shopper tried to change it, persisted checkboxes in **Address book**, and checkout prefilling after a change or deletion. The test removes its fixtures in `afterAll`.
