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

- [ ] **Vitest against the dev server.** Call the order handler with a controlled Stripe test adapter. Check database prices, both recipient paths with distinct test addresses and an overriding request value, and concurrent reservation of the last unit.
- [ ] **Manual verification.** Start checkout as both customer types, check the test payment form and private pending view, and compete for the last unit from a second browser.
- [ ] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.


### Verification notes

- Apply `db/24-stripe-checkout-session.sql` to an existing database. The configured database already had the column and enforces unique Stripe session IDs.
- For the controlled checkout tests, start the dev server with `STRIPE_TEST_PORT=43124 npm run dev`, then run `STRIPE_TEST_PORT=43124 npm test -- tests/orders.test.ts` in another terminal. All four passed. Temporarily changing the Pending label caused the guest confirmation test to fail, then the code was restored.
- The full `npm test` run reported 36 passing, 8 failing, and 5 skipped tests. The remaining failures were in account and registration scenarios, and the collection setup hook timed out. Lint passed. The build compiled and generated 25 pages with a temporary Turbopack worker-thread setting.
- Stripe's embedded form replaces the mockup's card fields and payment-method controls in the same payment section. Chrome rendered the real sandbox form and private Pending confirmation for a guest at desktop width and an account at mobile width. Chrome verified Pending in My orders. With the same last unit open in two browser profiles, the first shopper received a Stripe session and the second saw the affected product and size and retained the bag. The concurrent request test also passed in Vitest.
- The sandbox sessions matched the SEK receipt totals from Postgres. The guest order stored the submitted email. The account order and Stripe session used the account email when checkout sent a different address.
- To check by hand, start the dev server without `STRIPE_TEST_PORT`, add an item to the bag, and select **Continue to payment** as a guest and again while signed in. Open **View order status** and check **Pending**. Check **My orders** while signed in. For the last-unit check, open checkout with the same last unit in two browser profiles before continuing to payment. The second shopper should see the product and size and retain the bag.


## 25: Prefill checkout for signed-in shoppers

**Owner:** Orders   **User stories:** O2, A4, A6   **Blocked by:** nothing

### What to build

Show the account email and saved name and phone in checkout. Prefill the delivery address when exactly one saved Swedish address exists. Keep the delivery fields editable.

### Acceptance criteria

- [ ] With one saved Swedish address, checkout shows the available profile and address fields. With multiple Swedish addresses, it leaves address fields for the shopper to fill in.
- [ ] Guests can enter all applicable details. Editing prefilled delivery details keeps the original address book record and saves the submitted details on the order.

### Done when

- [ ] **Vitest against the dev server.** Fetch checkout with isolated profile and address fixtures for one and multiple Swedish addresses and as a guest. Check rendered values. Verify that submitted edits appear on an order and leave the saved address intact.
- [ ] **Manual verification.** Compare signed-in and guest checkout with the checkout mockup and use the form to edit a prefilled address.
- [ ] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.


## 26: Recover interrupted or expired payment sessions

**Owner:** Orders   **User stories:** O2, O3   **Blocked by:** 24

### What to build

Preserve the bag when the customer leaves payment. Handle Stripe session expiry and recover session creation errors without releasing a reservation belonging to an active session.

### Acceptance criteria

- [ ] Leaving payment keeps the bag. A signed checkout.session.expired event cancels a still-pending order and releases the reservation without changing stored stock.
- [ ] A confirmed Stripe setup failure shows an error and releases the reservation. After an uncertain timeout, retry with the same order and Stripe idempotency key and keep its existing reservation.

### Done when

- [ ] **Vitest against the dev server.** Use the order and webhook handlers with test sessions. Simulate a definitive setup failure, a timeout after session creation, and expiry. Check status and stock availability and verify that a late expiry cannot cancel a paid order.
- [ ] **Manual verification.** Leave Embedded Checkout and confirm the bag remains. Use a test session expiry and verify the cancelled confirmation and restored availability.
- [ ] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.


## 27: Commit confirmed Stripe payments once

**Owner:** Orders   **User stories:** O2, O3, A7, C3   **Blocked by:** 24

### What to build

Verify the raw Stripe webhook signature. For a confirmed payment, use Catalog’s stock operations inside the same Postgres transaction as the paid transition. After commit pass order ID to Accounts and affected product and size IDs to Catalog, with the order ID as log context. Attempt the Algolia handoff even if email fails.

### Acceptance criteria

- [ ] Pay a pending order and see Paid, one stock deduction, and the completed checkout clear its bag. A confirmation-page visit never writes payment status.
- [ ] Repeated or concurrent signed payment events produce one paid transition, one stock deduction and one of each post-commit handoff.
- [ ] An invalid signature returns 400. A failed payment transaction returns 500 and leaves the pending order and stock consistent for retry. A provider failure after commit is logged and the webhook returns 200.

### Done when

- [ ] **Vitest against the dev server.** Send signed events to the normal handler with test adapters. Check invalid signatures, transaction rollback, concurrent duplicate deliveries, the exact post-commit IDs, and that email failure still reaches the stock adapter.
- [ ] **Manual verification.** Pay with a Stripe test card and verify the status-only return, the bag, and the saved stock change. Resend the event and compare the results.
- [ ] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.


## 29: Verify the complete purchase on Vercel

**Owner:** Orders   **User stories:** C2, C3, O2, O3, A7, A8   **Blocked by:** 21, 22, 23, 25, 26, 28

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

## 30: Restrict shipping to Sweden

**Owner:** Orders   **User stories:** O2, A6   **Blocked by:** nothing

### What to build

Allow guests and signed-in shoppers to place orders for delivery within Sweden. Show Sweden as the fixed delivery country at checkout and remove any worldwide shipping option or delivery claim shown in the storefront. Validate the delivery country before starting an order. Show Sweden as the fixed country when adding or editing a member address.

### Acceptance criteria

- [x] Checkout offers delivery within Sweden only. A request to `POST /api/orders` with a delivery country other than Sweden returns 400 and creates no order or payment session.
- [x] The address book shows only Swedish addresses. Its add and edit forms show Sweden as the fixed country. The address API returns 400 for non-Swedish addresses.
- [ ] With a valid Swedish delivery address, continue from checkout to payment as a guest or signed-in shopper.

### Done when

- [ ] **Vitest against the dev server.** Submit otherwise valid orders with Swedish and non-Swedish delivery countries through the existing order handler. Check that the Swedish order reaches payment and that the rejected request creates no order or payment session. Use isolated fixtures and clean them up in `afterAll`.
- [ ] **Manual verification.** Compare checkout with the reference mockup on desktop and mobile, verify Sweden is the only delivery country, and continue to payment with a Swedish address. Document any approved visual deviations and elements deferred to other tickets.
- [ ] Observe the integration test fail with the country restriction temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and the browser check steps.

### Verification

- The order integration test first received 201 for `FR`. After the change it received 400, with no order created and unchanged stock. A subsequent `SE` order succeeded. The order suite passed all four tests.
- Chrome showed the fixed **Sweden** value beside the postcode on desktop and below it in the narrow layout. The approved visual difference from the mockup is the fixed country value in place of its France selector.
- Stripe payment verification depends on ticket 24. The integration test exercises the current demo order flow.

- The address-book tests first received 201 for a foreign create and 200 for a foreign edit. Both requests returned 400 after the fix. The tests also confirmed that a saved foreign fixture was hidden and that Swedish addresses could still be saved and edited.
- Chrome confirmed the fixed Sweden field at 1440 px and 390 px in checkout and the address book’s Add address form. The checkout mockup uses France in that field. The account mockup shows the account overview, and the address book uses its existing form layout.
- `npm test`: 35 passed, 9 failed, 5 skipped. All four order tests and all four address-book tests passed. The failures were in product availability, registration, email change, and order resend. `npm run build` and `npm run lint` exited successfully.
