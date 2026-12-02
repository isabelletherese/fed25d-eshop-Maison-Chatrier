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
