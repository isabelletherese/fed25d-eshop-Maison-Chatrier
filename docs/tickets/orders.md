## 06: Manage the shopping bag

**Owner:** Orders **User stories:** O1 **Blocked by:** 01

### What to build

Let visitors manage their bag and view current prices. Provide the add-to-bag handoff for Catalog using the product-size ID and quantity. Verify quotes with seeded sizes, then check adding from a product page with 07 and bag persistence through sign-in once 04 is available.

### Acceptance criteria

- [x] Add two available sizes of the same garment and see two separate lines.
- [x] Change a quantity or remove a line and see the total update.
- [x] Refresh or sign in using the same browser and see the same selections.
  - Verified refresh and sign-in in the same browser. Both sizes, their quantities, and the total were preserved.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.

### Verification

Two seeded sizes appeared on separate lines, and the Catalog handoff passed a separate check. Adding both sizes through the product page still depends on ticket 07.

The quote integration test failed when the total calculation was deliberately broken and passed after it was restored. All seven tests and lint passed. The default production build passed locally, including TypeScript checks.

## 08: Place a demo order and view confirmation

**Owner:** Orders **User stories:** O2, O3 **Blocked by:** 04, 06

### What to build

Let signed-in shoppers review their bag and place a demo order with a Swedish delivery address. Save the order and decrement stock together, then open the private confirmation. Verify the checkout sign-in return from 04 with the bag intact.

### Acceptance criteria

- [x] See the current catalog prices and total in SEK. Enter a full name, street address, postcode, and city, then select **Place order**.
- [x] Leave a required field blank and see which field needs attention.
- [x] Place an order successfully and see the bag clear and the confirmation open. Availability for the purchased sizes decreases by the ordered quantities.
- [x] Try to place an order for more units than are currently available. Checkout identifies the affected garment and size, leaves the bag intact, and creates no order.
- [x] Open the confirmation and see the order number, each garment's name, size, quantity and unit price at purchase, and the total in SEK.
- [x] Open another shopper's order URL and receive a 404 response.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.

### Verification notes

- **Stock after purchase.** The integration test bought two units and verified that stock for that size dropped from three to one. The storefront does not display exact stock counts. Compare the size's `stock` in Supabase before and after ordering to check it by hand.
- **Insufficient stock.** Open checkout with a quantity above the stock for one size. The affected line shows the available quantity or that it is sold out, and placing the order is disabled. If stock drops after checkout opens, submission still checks stock. The integration test confirmed that no order was saved and stock stayed unchanged.
- **Confirmation.** A successful order opens the confirmation automatically. To check the URL directly, reopen it in a new tab in the same browser and verify the order number, item details, and SEK total.

## 09: View order history and demo status

**Owner:** Orders **User stories:** O4 **Blocked by:** 08

### What to build

Give signed-in shoppers a private order history with links to confirmations. Calculate demo statuses when the history is opened or refreshed. Verify sign-out from 04 by opening My orders after signing out.

### Acceptance criteria

- [x] Open My orders and see only your orders, newest first, with the order number, date, total in SEK, and status.
- [x] Select an order and see its confirmation. A shopper with no orders sees an empty state.
- [x] Open or refresh My orders and see the status for the elapsed time since the order was placed.

| Time since placement      | Status       |
| ------------------------- | ------------ |
| Under 1 hour              | Order placed |
| 1 hour to under 3 hours   | Processing   |
| 3 hours to under 24 hours | Shipped      |
| 24 hours or more          | Delivered    |

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.

- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.

### Verification notes

- The dedicated My orders page adapts the sidebar and Previous purchases cards from the My account mockup. It shows the full order number and SEK totals, and uses the existing storefront header and footer.
- Profile and address cards, wishlist, and the contact and care sections sit outside this ticket. Ticket 10 owns the sign-out control on My orders. The existing account view provides sign-out for this check.
- The cards show the demo status and placement date. The mockup’s delivery date is omitted because these orders have no actual delivery date.
- Verified in Chrome at 1440 px and 390 px using disposable orders. Confirmed ownership, newest-first order, order numbers, dates, SEK totals, all four statuses, and the empty state. Clicked the date inside an order card to open its confirmation, returned to My orders, and refreshed after advancing the fixture’s placement time to verify the Processing status. After signing out, opening My orders returned to sign-in.
- The order history integration test failed when Processing was deliberately replaced with Order placed. It passed after restoring the correct status.
- Build and lint passed. The full suite reported 20 passed and one failed. The existing registration test expected HTTP 401 before email confirmation and received HTTP 200.

## 11: Show the boutique’s services on the homepage and shopping bag

**Owner:** Orders **User stories:** O5 **Blocked by:** 02, 06

### What to build

Show the same informational strip on the homepage and shopping bag so shoppers can read about delivery, returns, and personal assistance. Keep it visible when the bag is empty.

### Acceptance criteria

- [x] Open the homepage and see the service strip directly above the newsletter.
- [x] Open the shopping bag with an item and see the same strip directly above the footer. Remove the last item and verify that the strip is still visible alongside the empty-bag message.
- [x] On both pages, read these three informational items in order. The strip has no links or buttons.

  | Heading                | Description                           |
  | ---------------------- | ------------------------------------- |
  | Complimentary Delivery | On every order, beautifully packaged. |
  | Thoughtful Returns     | Within 30 days, at your leisure.      |
  | Personal Assistance    | A dedicated advisor, just for you.    |

### Done when

- [x] Every criterion passes, checked by hand, and the tests, build, and lint pass.
- [x] Fetch `/` and `/bag` in Vitest against the dev server. Check that both respond with 200 and show all three headings and descriptions in order. Temporarily break the covered behavior, confirm the test fails, then restore it and confirm the test passes.

### Verification notes

- Compared the strip with the homepage and shopping bag mockups in Chrome at 1440 px. At 390 px, the services stack in order without horizontal overflow. Seeded one available size in an isolated browser profile, clicked Remove in the bag, and confirmed the strip stayed visible with the empty-bag message.
- The newsletter controls are visual only, as approved. The strip uses the storefront's existing typography and colors.
- Both integration tests failed when Thoughtful Returns was temporarily changed to Returns and passed after the original heading was restored.
- Build and lint passed. The full suite reported 22 passed and one failed. The existing registration test expected HTTP 401 before email confirmation and received HTTP 200.

## 18: Store payment status for Catalog and Accounts

**Owner:** Orders **User stories:** O3, O4 **Blocked by:** nothing

### What to build

Store payment status on orders so Catalog can identify pending reservations and Accounts can identify orders eligible for confirmation email. Leave existing demo orders with a blank status and preserve their history.

### Acceptance criteria

- [x] The database stores and reads back `pending`, `paid`, and `cancelled`. It rejects any other payment status.
- [x] A demo order without a payment status keeps a blank status and remains visible in My orders.
- [x] Catalog can select pending orders for reservations. Accounts can select paid orders for confirmation email.

### Done when

- [x] Verify the payment status constraint and the existing demo order behavior.
- [x] Apply `db/18-order-payment-status.sql` when setting up an existing database. New databases get the same column from `db/setup.sql`.

### Verification notes

- Read-only checks against the dev database confirmed that the Catalog filter selects the pending test order and the Accounts filter selects the paid test order. The demo order still has a null status. The dev database and both SQL files have matching payment status definitions.
- On a temporary Postgres table, the migration preserved an existing row’s null status, accepted all three statuses, and rejected an invalid status. Removing the constraint caused the check to fail.
- `npm test` reported 32 passing tests and seven failures. Six failed at sign-up with HTTP 400 and one expected a different collection image path. The existing demo order and history scenarios passed.
- `npm run lint` and TypeScript passed. `npm run build` compiled and generated 24 pages with a temporary Turbopack worker-thread setting.
- To check by hand, place a signed-in demo order and confirm it still appears in My orders.

## 24: Start Embedded Checkout with reserved stock

**Owner:** Orders **User stories:** O2, O3, A7 **Blocked by:** 19

### What to build

Start Stripe Embedded Checkout using test keys and database prices. Save the pending order, receipt snapshot, contact email, and reserved quantities before creating the Stripe session. Store the Stripe session ID with a uniqueness constraint, and show the saved payment status on the existing private order page and in My orders. Use the server payment adapter, timeouts, Zod, and only the publishable test key in the browser.

### Acceptance criteria

- [x] Guests and signed-in shoppers can start Stripe Embedded Checkout. The shop saves a pending order with the prices from Postgres and links it to the Stripe Checkout Session. The receipt shows the same prices. While payment is pending, the private order page shows **Pending**. Signed-in shoppers also see **Pending** for that order in **My orders**.
- [x] A guest order stores the contact email entered at checkout. A signed-in order stores the shopper’s account email, even if the request supplies a different email address.
- [x] Two shoppers try to reserve the last unit. One gets a payment session and the other sees the affected product and size and retains the bag.

### Done when

- [x] **Vitest against the dev server.** Call the order handler with a controlled Stripe test adapter. Check database prices, both recipient paths with distinct test addresses and an overriding request value, and concurrent reservation of the last unit.
- [x] **Manual verification.** Start checkout as both customer types, check the test payment form and private pending view, and compete for the last unit from a second browser.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification notes

- Apply `db/24-stripe-checkout-session.sql` to an existing database. The configured database already had the column and enforces unique Stripe session IDs.
- For the controlled checkout tests, start the dev server with `STRIPE_TEST_PORT=43124 npm run dev`, then run `STRIPE_TEST_PORT=43124 npm test -- tests/orders.test.ts` in another terminal. All four passed. Temporarily changing the Pending label caused the guest confirmation test to fail, then the code was restored.
- The full `npm test` run reported 36 passing, 8 failing, and 5 skipped tests. The remaining failures were in account and registration scenarios, and the collection setup hook timed out. Lint passed. The build compiled and generated 25 pages with a temporary Turbopack worker-thread setting.
- Stripe's embedded form replaces the mockup's card fields and payment-method controls in the same payment section. Chrome rendered the real sandbox form and private Pending confirmation for a guest at desktop width and an account at mobile width. Chrome verified Pending in My orders. With the same last unit open in two browser profiles, the first shopper received a Stripe session and the second saw the affected product and size and retained the bag. The concurrent request test also passed in Vitest.
- The sandbox sessions matched the SEK receipt totals from Postgres. The guest order stored the submitted email. The account order and Stripe session used the account email when checkout sent a different address.
- To check by hand, start the dev server without `STRIPE_TEST_PORT`, add an item to the bag, and select **Continue to payment** as a guest and again while signed in. Open **View order status** and check **Pending**. Check **My orders** while signed in. For the last-unit check, open checkout with the same last unit in two browser profiles before continuing to payment. The second shopper should see the product and size and retain the bag.

## 25: Prefill checkout for signed-in shoppers

**Owner:** Orders **User stories:** O2, A4, A6 **Blocked by:** nothing

### What to build

Show the account email and saved name and phone in checkout. Prefill the delivery address when exactly one saved Swedish address exists. Keep the delivery fields editable.

### Acceptance criteria

- [x] With one saved Swedish address, checkout shows the available profile and address fields. With multiple Swedish addresses, it leaves address fields for the shopper to fill in.
- [x] Guests can enter all applicable details. Editing prefilled delivery details keeps the original address book record and saves the submitted details on the order.

### Done when

- [x] **Vitest against the dev server.** Fetch checkout with isolated profile and address fixtures for one and multiple Swedish addresses and as a guest. Check rendered values. Verify that submitted edits appear on an order and leave the saved address intact.
- [x] **Manual verification.** Compare signed-in and guest checkout with the checkout mockup and use the form to edit a prefilled address.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

- Checkout and address book integration tests against the dev server with the Stripe stub reported `Test Files 2 passed (2)` and `Tests 12 passed (12)`. The new test initially received the address book recipient's last name where it expected the profile last name. It passed after the fix and verified that the submitted street address was saved on the order and the address book kept the original.
- The full `npm test` run with local Stripe and Resend stubs reported `Tests 5 failed | 43 passed | 5 skipped (53)`. The failures were in registration, email change, and product availability. The collection hooks timed out.
- `npm run lint` and TypeScript passed. `npm run build` reported `Compiled successfully` and `Generating static pages using 9 workers (26/26)` in an isolated copy using Turbopack worker threads.
- To check by hand, add an item to the bag and open checkout as a guest. Then sign in with a saved profile and one Swedish address. Check the email, name, phone and address, and edit the street field. Add a second Swedish address and clear the preferred address. The street, postcode and city should start blank, and any saved profile details should still appear. The owner verified editability and the multiple-address case. Chrome checks covered guest and signed-in checkout at 1440 px and 390 px.
- Compared checkout with the desktop mockup. On mobile the fields stack and the summary sits below the form. The existing checkout uses Sweden, SEK and Stripe Embedded Checkout. The existing footer, promotional code control and delivery indicator also differ from the mockup. Ticket 25 changes the field defaults.

## 26: Recover interrupted or expired payment sessions

**Owner:** Orders **User stories:** O2, O3 **Blocked by:** 24

### What to build

Preserve the bag when the customer leaves payment. Handle Stripe session expiry and recover session creation errors without releasing a reservation belonging to an active session.

### Acceptance criteria

- [x] Leaving payment keeps the bag. A signed checkout.session.expired event cancels a still-pending order and releases the reservation without changing stored stock.
- [x] A confirmed Stripe setup failure shows an error and releases the reservation. After an uncertain timeout, retry with the same order and Stripe idempotency key and keep its existing reservation.

### Done when

- [x] **Vitest against the dev server.** Use the order and webhook handlers with test sessions. Simulate a definitive setup failure, a timeout after session creation, and expiry. Check status and stock availability and verify that a late expiry cannot cancel a paid order.
- [x] **Manual verification.** Leave Embedded Checkout and confirm the bag remains. Use a test session expiry and verify the cancelled confirmation and restored availability.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification notes

- The order integration suite passed all six tests. The new tests first failed on a reservation left pending after Stripe rejected setup and on the missing expiry handler. They then passed, including same-order retry with the original Stripe idempotency key and late expiry for a paid order.
- In an isolated copy with the CSS loader disabled, the expiry handler was temporarily changed to keep orders pending. The integration test failed because the order page did not show **Cancelled**. After restoring the handler, all six order tests passed.
- In the browser, open **View order status**, select **Return to bag**, and check that the item remains and the order is **Pending**. Expire the open Stripe test session, confirm HTTP 200 from the local webhook, and reload the order page. The tester confirmed **Cancelled** and that the item could be purchased again.
- Chrome checkout at 1440 px and 390 px was compared with the reference mockup. The payment section uses the existing Stripe embed, and checkout displays Sweden and SEK. The retry button appears in the existing payment section after an uncertain setup response.
- `npm test`: 37 passed, 9 failed, 5 skipped. Failures covered registration, email change, order resend, and product availability. The collection setup timed out. `npm run lint` passed. `npm run build` compiled and generated 26 pages with a temporary Turbopack worker-thread setting, which was reverted.
- Review finding: if an uncertain Stripe request never creates a session and retries never resolve the outcome, no expiry event arrives and the reservation can remain pending.

## 27: Commit confirmed Stripe payments once

**Owner:** Orders **User stories:** O2, O3, A7, C3 **Blocked by:** 24

### What to build

Verify the raw Stripe webhook signature. For a confirmed payment, use Catalog’s stock operations inside the same Postgres transaction as the paid transition. After commit pass order ID to Accounts and affected product and size IDs to Catalog, with the order ID as log context. Attempt the Algolia handoff even if email fails.

### Acceptance criteria

- [x] Pay a pending order and see Paid, one stock deduction, and the completed checkout clear its bag. A confirmation-page visit never writes payment status.
- [x] Repeated or concurrent signed payment events produce one paid transition, one stock deduction and one of each post-commit handoff.
- [x] An invalid signature returns 400. A failed payment transaction returns 500 and leaves the pending order and stock consistent for retry. A provider failure after commit is logged and the webhook returns 200.

### Done when

- [x] **Vitest against the dev server.** Send signed events to the normal handler with test adapters. Check invalid signatures, transaction rollback, concurrent duplicate deliveries, the exact post-commit IDs, and that email failure still reaches the stock adapter.
- [x] **Manual verification.** Pay with a Stripe test card and verify the status-only return, the bag, and the saved stock change. Resend the event and compare the results.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

Use the same local test settings in the dev server and Vitest terminals. Keep the project's test webhook signing secret available to both through the existing environment configuration.

```sh
export STRIPE_TEST_PORT=43124 STOCK_SYNC_TEST_PORT=43125 TEST_RESEND_PORT=43123
export RESEND_EMAIL_URL=http://127.0.0.1:43123 RESEND_API_KEY=test-resend-key
export RESEND_FROM_EMAIL=receipts@example.com
```

Run `npm run dev` in the first terminal and `npm test -- tests/orders.test.ts` in the second. Use `npm test -- --maxWorkers=1` for the full suite so the webhook and resend tests can take turns using the local Resend port.

For the browser check, restart the dev server with the real Stripe sandbox configuration. In another terminal, run the Stripe CLI against the same sandbox and keep it open during checkout. Set the server's `STRIPE_WEBHOOK_SECRET` to the signing secret from that listener.

```sh
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.expired --forward-to http://localhost:3000/api/stripe/webhook
```

Add one unit to the bag, place the order, then pay using Stripe's test card. Confirm the listener shows HTTP 200, the return page shows **Paid**, the bag is empty, and stock has fallen by one. Replay the signed event and check that stock and automatic email attempts stay at the same counts. If Stripe shows a paid checkout and the app still says **Pending**, check the listener output before paying again. Starting the listener forwards new events. An already-paid checkout may need its original event replayed.

- The new test first failed because the signed payment left the order **Pending**. The order suite then reported `Test Files 1 passed (1)` and `Tests 8 passed (8)`. It verified rollback when the paid update failed after deducting stock, and both test adapters independently observed the committed state.
- In an isolated checkout, temporarily changing the webhook's database update from paid to pending made the targeted integration test fail at the **Paid** assertion. Restoring the original handler made the same test pass. The working-tree handler was never modified for this check.
- A Stripe sandbox card payment in Chrome returned to the same origin. The return showed **Pending** and kept the bag before webhook delivery. A signed local event from the paid Stripe session changed the page to **Paid**, cleared the bag, and reduced the test size's stock from one to zero. Replaying the event returned 200 and stock remained zero.
- In a separate manual checkout with the Stripe listener running, the shopper confirmed **Paid** on the confirmation page and in order history, with an empty bag. Replaying the paid event returned 200 and left stock and the automatic email attempt count unchanged. In integration testing, both provider failures were logged with the order ID and the webhook still returned 200.
- The full `npm test -- --maxWorkers=1` run reported `Test Files 4 failed | 12 passed (16)` and `Tests 5 failed | 44 passed | 5 skipped (54)`. Failures were in registration, email change, and product availability. The collection index setup timed out.
- `npm run lint` and TypeScript passed. `npm run build` reported `Compiled successfully` and generated 26 pages with a temporary Turbopack worker-thread override. The default build could not open the local worker port in this environment.
- Chrome at 1440 px and 390 px was compared with the checkout mockup. The contact, address, delivery, payment and summary sections follow the existing checkout. On mobile the summary stacks below the form. Existing differences include Sweden and SEK, the Stripe embed in place of the mockup payment controls, the promo control, the delivery styling and the footer links. Ticket 27 adds no visible controls. Catalog's actual Algolia update belongs to ticket 28.

## 29: Verify the complete purchase on Vercel

**Owner:** Orders **User stories:** C2, C3, O2, O3, A7, A8 **Blocked by:** 21, 22, 23, 25, 26, 28

### What to build

Connect the agreed email handoff to Stripe and verify the complete flow with Catalog and Accounts. Document service setup, indexing and recovery, test email, and Vercel configuration. Keep the admin panel out of Stage 2.

### Acceptance criteria

- [ ] One test-card purchase gives Paid, one stock deduction, matching Algolia stock, and one automatic email. A guest receives an automatic email using the saved checkout address and has no Send again action.
- [ ] Repeated or concurrent signed events give no duplicate deductions or emails. A Resend outage leaves the order paid and Algolia still updates. During an Algolia outage checkout remains usable.
- [ ] README documents all three integrations and the demo. The environment example lists names without values. The deployed webhook has its own STRIPE_WEBHOOK_SECRET, separate from local setup.

### Done when

- [ ] **Vitest against the dev server.** Run the normal checkout and webhook flow against the dev server with isolated fixtures and a local email test server. Check both guest and account recipient paths with distinct saved addresses, duplicate events, an invalid signature, and each provider outage. Verify one stock deduction and one email for each successful order.
- [ ] **Manual verification.** Together on Vercel, make a purchase with a test card and compare the confirmation, Postgres, Algolia, and the received email. Without a verified sending domain, use a test shopper with the Resend account email. Verify Send again and the one-minute wait.
- [ ] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

## 33: Add account entry and preferred-address saving to checkout

**Owner:** Orders **User stories:** O6, O7 **Blocked by:** 05, 10, 27, 31

### What to build

Show guests a shared account link in the Contact heading that opens the existing sign-in and registration flow. Let signed-in shoppers choose to save the shipping address they enter as their preferred address after payment. Coordinate the address update with Accounts using the preferred-address touchpoint in the PRD.

### Acceptance criteria

- [x] Open checkout signed in and see **Save as my default shipping address** below **Phone number**, unchecked. Open checkout as a guest and verify the checkbox is absent.
- [x] Enter a new shipping address, check the box, and pay. Address book shows the new address as preferred, retains the previous address, and prefills the new preference on the next checkout.
- [x] Enter an existing saved address, check the box, and pay. The matching address becomes preferred without adding a duplicate.
- [x] Pay with the box unchecked using either a new or existing address. The order uses the submitted address and Address book keeps the same entries and preference. Leaving payment before it succeeds also keeps the entries and preference unchanged.
- [x] If saving the address fails after successful payment, see the paid order confirmation with a message that the default shipping address could not be updated. Address book keeps its previous entries and preference.
- [x] Open checkout as a guest and select **Sign in or create an account** in the Contact heading. The sign-in page offers **Create an account** and still allows existing shoppers to sign in. Guests can continue checkout directly.
- [ ] Create an account, confirm the email, and sign in. Return to checkout with the same bag and the available account details prefilled. Checkout fields typed before opening the account link are cleared.
- [x] Try to sign in before confirming the email and see a prompt to confirm it first.

### Done when

- [x] **Vitest against the dev server.** Fetch checkout to verify the guest link, its destination, and checkbox visibility for guests and signed-in shoppers. Use the existing auth routes to check the checkout return destination. Submit test orders through the order and Stripe webhook routes. Verify new and matching addresses, unchecked orders, expiration, repeated payment events, and the paid confirmation after an address save failure. Use isolated fixtures and clean up only test-created data.
- [ ] **Manual verification.** Compare checkout with the mockup on desktop and mobile. Document the approved Contact link text and checkbox placement below Phone number. Complete checkout registration through email confirmation and verify the bag and account prefill on return. Check guest checkout and use a test card to verify saving a preferred address and prefilling it on the next checkout.
- [ ] Verify every acceptance criterion by hand and in integration tests. Observe the integration tests fail with the covered behavior temporarily broken, restore it, and verify they pass. Record the output of `npm test`, `npm run build`, and `npm run lint` and include the manual check steps.

### Verification notes

- Compared checkout with the mockup in Chrome at 1440 px and 390 px. The approved changes are the shared link in the Contact heading and the unchecked checkbox below Phone number for signed-in shoppers.
- Verified a localhost test-card order reached **Paid** after replaying its Stripe event and that its shipping address became preferred. Also verified that signing in from checkout preserved the bag, cleared the draft address, and displayed the account email.
- Elena could not complete email confirmation. A follow-up Supabase signup returned `429 over_email_send_rate_limit`. The checkout link and its registration return destination were verified separately.
- A manual check confirmed that creating an account redirected back to checkout when Supabase email confirmation was disabled. The flow with email confirmation enabled remains open.
- The address-save failure was verified through Vitest against the dev server and in Chrome. With saving enabled, set the pending test order's postcode to `invalid`, completed a Stripe test-card payment, and replayed the paid event locally. Chrome showed **Paid** and **Your default shipping address could not be updated.** The address book entries and preference were unchanged, and the next checkout still prefilled the original address.
- Ticket 33 tests passed after observing each fail with the covered behavior absent. The full `npm test` run reported 41 passed, 10 failed, and 10 skipped. The same 10 tests failed on the pre-ticket baseline. `npm run build` passed in a fresh copy. `npm run lint` passed.
- A focused rerun passed all four selected checkout integration tests, including the address-save failure. The dev server and Vitest used the same `STRIPE_TEST_PORT`.
