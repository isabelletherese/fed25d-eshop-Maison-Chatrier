# PRD: Maison Chatrier

## The product

Maison Chatrier is a fictional high-fashion boutique for shoppers discovering its clothing online. Stage 1 lets them browse an editorial collection, choose an available size, place a demo order, and follow its simulated progress. Use the mockups in `docs/design/` for visual direction and the requirements below for behavior and content.

## Users

| Who               | What they can do                                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitor           | Browse, search, filter and sort the collection, view a product, manage a shopping bag, and register or sign in.                                                                  |
| Signed-in shopper | Do everything a visitor can do, place a demo order, view their own confirmation and order history, update their personal details, manage saved shipping addresses, and sign out. |

## Pages

| URL                         | What it shows                                                                                                | Who can see it               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `/`                         | Maison Chatrier, an entry to the collection, and the service strip.                                          | Everyone                     |
| `/collection`               | Six pieces with live name search, category filtering, and price sorting. The URL preserves the current view. | Everyone                     |
| `/products/[slug]`          | Photos, price in SEK, fit description, size availability, and add to bag.                                    | Everyone                     |
| `/bag`                      | Selected pieces and sizes, quantities, total, a link to checkout, and the service strip.                     | Everyone                     |
| `/sign-up`                  | Email and password registration and the email confirmation prompt.                                           | Everyone                     |
| `/sign-in`                  | Email and password sign-in.                                                                                  | Everyone                     |
| `/account`                  | My account, with profile details, last shipping address, and the two most recent purchases.                  | Signed-in shoppers           |
| `/account/personal-details` | Personal details, with forms to update name and phone and request a confirmed change of account email.       | Signed-in shoppers           |
| `/account/address-book`     | Saved shipping addresses from around the world and a form to add or edit an address.                         | Signed-in shoppers           |
| `/checkout`                 | Order review and Swedish delivery address form.                                                              | Signed-in shoppers           |
| `/orders/[id]`              | Confirmation with the order number, items, and total.                                                        | Shopper who placed the order |
| `/orders`                   | My orders, with the shopper's purchases and their current demo statuses.                                     | Signed-in shoppers           |

## User stories

### Catalog (C)

**C1. Discover the boutique**  
As a first-time visitor, I want an introduction to Maison Chatrier, so that I can discover the collection.

- [ ] Open the homepage and follow its collection link to the shop.

**C2. Browse the collection**  
As a shopper, I want the collection to respond as I search, filter, and sort, so that I can find garments without submitting a form.

- [ ] Open the collection with no controls selected and see six garments in curated order across outerwear, tops, and trousers.
- [ ] Select **Outerwear** and type `CoAt`. The results update as you type and show only garments in the selected category whose names contain the text, regardless of case. Category changes apply immediately, and there is no **Apply** button.
- [ ] Switch between **Price low to high** and **Price high to low**. The matching garments reorder immediately.
- [ ] Search for a name with no matches. The empty state appears and the search text, category, and sort remain visible. Clear the search text to see all garments in the selected category in the selected order.
- [ ] Reload or open a shared collection URL with active selections. The same search text, category, sort, and results appear.
- [ ] Open the collection from the homepage, change the controls, and press **Back** once. The browser returns to the homepage because changes replace the current URL history entry.

**C3. Choose an available size**  
As a shopper, I want to see how a garment looks and fits and which sizes are available, so that I can choose a piece confidently.

- [ ] Open a garment and see photos, a fit description, one color, a price in SEK, and sizes XS–L.
- [ ] Open the launch garment with a sold-out size and verify that size is marked sold out and cannot be added.
- [ ] Select an available size and add it to the bag.

### Accounts (A)

**A1. Register and confirm an email**  
As a visitor, I want to register with my email and password, so that I can place demo orders.

- [ ] Register and see a prompt to check email. Confirm the address using the email link, then sign in with the registered credentials.
- [ ] Try to sign in before confirming the email and see a message to confirm it first.

**A2. Sign in and out**  
As a shopper, I want to sign in when I am ready to check out and sign out when I finish, so that I can use my account and keep my orders private.

- [ ] Open checkout while signed out, sign in, and return to checkout with the bag intact.
- [x] Enter incorrect credentials and see a clear error.
- [x] Sign out and open My orders. Sign-in is required.

**A3. View My account**

As a signed-in shopper, I want to see my account details and recent purchases, so that I can find my orders and see the delivery details I last used.

- [ ] Select **Account** in the header or sign in normally and arrive at `/account`. Signing in from checkout still returns to `/checkout`.
- [ ] Open `/account` signed out and land on `/sign-in`. Select **Sign out** from My account and verify that visiting `/account` again requires sign-in.
- [ ] Open **Your profile** and see the account email. See the saved name and phone when a profile exists. Otherwise, see any available name and phone labelled as details from the latest own order. See that order’s delivery address under **Last shipping address**.
- [ ] Open My account with no orders and no saved profile and see **Welcome back.**, **No shipping address yet.**, and an empty **Previous purchases** section.
- [ ] Open **Previous purchases** and see up to two own orders, newest first, with product photos, names, item counts, order numbers, dates, current demo statuses, and totals in SEK.
- [ ] Select **View order** to open its confirmation. Select **My orders** or **View all orders** to open the full history.
- [ ] Compare the page with the My account mockup. On desktop, see the account sidebar and two profile cards side by side. On mobile, see the menu above the content and the cards stacked. The page uses the shared storefront header and footer and shows the contact and care sections as text.

**A4. View and update personal details**

As a signed-in shopper, I want to view and update my name and phone number, so that my account shows my current details.

- [ ] Select **Personal details** in the account menu or **Edit** on the personal details card. Both open `/account/personal-details`. Open the URL signed out and land on `/sign-in`.
- [ ] See the current account email and saved name and phone. Before saving a profile, see name and phone prefilled from the latest own order when available, or blank when there are no orders.
- [ ] Edit the name or phone and select **Save changes**. See a success message and the updated values after reloading the page and opening **My account**. Clear the phone and verify that both pages keep it empty after saving.
- [ ] Submit a blank name. See an error at the name field, keep the entered values, and verify that the saved profile did not change.
- [ ] On desktop, see the form beside the shared account menu. On mobile, see it below the menu. **Personal details** is active, and the storefront header and footer are visible.

**A5. Change account email**

As a signed-in shopper, I want to request an email change and confirm it by email, so that I can sign in with my new address securely.

- [ ] Request a change in the separate email form on **Personal details**. See that the change is pending and that the current email is still displayed.
- [ ] Complete the email confirmation, then sign in with the new address. See it on **Personal details** and **My account**.
- [ ] Request an address that is already in use. See a clear error and verify that the current address stays the same.

**A6. Manage saved shipping addresses**

As a signed-in shopper, I want to add, edit, and delete my saved shipping addresses, so that I can keep them up to date in my account.

- [ ] Select **Address book** in the account menu or **Edit** on the **Last shipping address** card to open `/account/address-book`. Open the URL signed out and land on `/sign-in`.
- [ ] With no saved addresses, see **No saved addresses yet** and **Add address**, even if **Last shipping address** shows a previous delivery address.
- [ ] Select **Add address**, choose a country or territory, and enter a recipient name, street address, and city. Save with the phone field blank. See a confirmation and the new card with its country at the top of the list.
- [ ] Save a Swedish address using either `123 45` or `12345`. Save an address outside Sweden with a postcode containing letters and spaces, and another without a postcode. Save a region when applicable and see it on the card.
- [ ] Submit the form with a missing required field or an invalid Swedish postcode. See an error beside the relevant field and verify that the entered values remain available to correct.
- [ ] Select **Edit ↗** at the top right of a saved address card and see its current values. Select **Cancel** and see the original card. Reopen the form, save a change, and see a confirmation and the updated card in the same position.
- [ ] Open **Edit**, select **Delete**, and cancel the confirmation to return to the edit form with the address intact. Confirm deletion and see it removed. Delete the last saved address and see the empty state again.
- [ ] After changing or deleting a saved address, verify that **Last shipping address** and the corresponding order confirmation still show the original delivery details.
- [ ] See the account menu beside the address book on desktop and above it on mobile, with **Address book** marked active.

### Orders (O)

**O1. Manage a shopping bag**  
As a shopper, I want to manage my bag before signing in, so that I can decide what to order.

- [ ] Add two available sizes of the same garment and see two separate lines.
- [ ] Change a quantity or remove a line and see the total update.
- [ ] Refresh or sign in using the same browser and see the same selections.

**O2. Place a demo order**  
As a signed-in shopper, I want to review my bag and enter a Swedish delivery address, so that I can place a demo order.

- [ ] See the current catalog prices and total in SEK. Enter a full name, street address, postcode, and city, then select **Place demo order**.
- [ ] Leave a required field blank and see which field needs attention.
- [ ] Place an order successfully and see the bag clear and the confirmation open. Availability for the purchased sizes decreases by the ordered quantities.
- [ ] Try to place an order for more units than are currently available. Checkout identifies the affected garment and size, leaves the bag intact, and creates no order.

**O3. View an order confirmation**  
As a shopper who placed an order, I want to see what I ordered, so that I can verify my purchase.

- [ ] Open the confirmation and see the order number, each garment's name, size, quantity and unit price at purchase, and the total in SEK.
- [ ] Open another shopper's order URL and receive a 404 response.

**O4. See order history and demo status**  
As a signed-in shopper, I want to see my past demo orders and their statuses, so that I can follow their simulated progress.

- [ ] Open My orders and see only your orders, newest first, with the order number, date, total in SEK, and status.
- [ ] Select an order and see its confirmation. A shopper with no orders sees an empty state.
- [ ] Open or refresh My orders and see the status for the elapsed time since the order was placed.

| Time since placement      | Status       |
| ------------------------- | ------------ |
| Under 1 hour              | Order placed |
| 1 hour to under 3 hours   | Processing   |
| 3 hours to under 24 hours | Shipped      |
| 24 hours or more          | Delivered    |

**O5. See the boutique’s services**

As a shopper, I want to see the boutique’s delivery, returns, and assistance information while browsing and reviewing my bag, so that I know what service to expect.

- [ ] Open the homepage and see the service strip directly above the newsletter.
- [ ] Open the shopping bag with an item and see the same strip directly above the footer. Remove the last item and verify that the strip is still visible alongside the empty-bag message.
- [ ] On both pages, read these three informational items in order. The strip has no links or buttons.

  | Heading                | Description                           |
  | ---------------------- | ------------------------------------- |
  | Complimentary Delivery | On every order, beautifully packaged. |
  | Thoughtful Returns     | Within 30 days, at your leisure.      |
  | Personal Assistance    | A dedicated advisor, just for you.    |

## The API

| Method | Route                           | Takes                                                                                                                | Who may call it                | Status codes                                                                                                                   |
| ------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/auth/sign-up`             | Email, password, optional checkout return destination                                                                | Visitor                        | 202 accepted, 400 registration failed                                                                                          |
| GET    | `/api/auth/confirm`             | Supabase confirmation token, confirmation purpose, and optional checkout return destination                          | Visitor with confirmation link | 303 redirect to sign-in, 400 invalid confirmation                                                                              |
| POST   | `/api/auth/sign-in`             | Email, password, optional checkout return destination                                                                | Visitor                        | 200 signed in, 401 sign-in failed                                                                                              |
| POST   | `/api/auth/sign-out`            | Current session                                                                                                      | Signed-in shopper              | 204 signed out                                                                                                                 |
| PATCH  | `/api/account/personal-details` | Name and optional phone number                                                                                       | Signed-in shopper              | 200 profile saved, 400 name required, 401 sign-in required                                                                     |
| POST   | `/api/account/email-change`     | New email address                                                                                                    | Signed-in shopper              | 202 confirmation requested, 400 change request rejected, 401 sign-in required                                                  |
| POST   | `/api/account/addresses`        | Country, recipient name, street address, city, region and phone if provided, postcode required in Sweden             | Signed-in shopper              | 201 address saved, 400 invalid fields, 401 sign-in required                                                                    |
| PATCH  | `/api/account/addresses/[id]`   | Address ID, country, recipient name, street address, city, region and phone if provided, postcode required in Sweden | Signed-in shopper              | 200 address updated, 400 invalid fields, 401 sign-in required, 404 address unavailable to shopper                              |
| DELETE | `/api/account/addresses/[id]`   | Address ID                                                                                                           | Signed-in shopper              | 204 address deleted, 401 sign-in required, 404 address unavailable to shopper                                                  |
| POST   | `/api/bag/quote`                | Product-size IDs and quantities from the browser bag                                                                 | Everyone                       | 200 bag lines with current prices and total                                                                                    |
| POST   | `/api/orders`                   | Product-size IDs, quantities, full name, street address, postcode, and city                                          | Signed-in shopper              | 201 created with confirmation URL, 400 missing required field, 401 sign-in required, 409 insufficient stock with affected line |

## Touchpoints

| What                              | Who builds it | Who uses it | Agreement                                                                                                                                                                    |
| --------------------------------- | ------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product size and availability     | Catalog       | Orders      | Every garment and size combination has a stable ID. Orders uses it to look up the garment, SEK price, and stock.                                                             |
| Add to bag                        | Orders        | Catalog     | The product page passes the selected product-size ID and quantity to the browser bag.                                                                                        |
| Service strip                     | Orders        | Catalog     | The homepage and shopping bag display the same shared strip with the copy in O5.                                                                                             |
| Session and checkout return       | Accounts      | Orders      | The server can identify the signed-in shopper. Sign-up, confirmation and sign-in preserve the checkout return destination when applicable.                                   |
| Order placement and confirmation  | Orders        | Orders      | Validate availability, save the order and its item snapshots, and decrement stock in one transaction. Confirmation and history use the signed-in shopper's identity.         |
| Account order preview             | Orders        | Accounts    | My account uses the same shopper ownership, order details, totals, and demo status rules as My orders. Guest orders stay outside the signed-in shopper's preview.            |
| Profile fallback                  | Orders        | Accounts    | Personal details and My account can use the name and phone from the latest own order until the shopper saves a profile. Profile changes leave existing order details intact. |
| Saved addresses and order history | Accounts      | Orders      | Saved addresses belong to the shopper. Changes to them leave checkout and the delivery snapshots on existing orders intact.                                                  |

## Testing

- Run Vitest 3 integration tests against the dev server. Use the Route Handler when the story has one and fetch the page by URL for page behavior. Verify the response status and what the response or page shows. Check each ticket by hand in a browser as well, and demonstrate that its integration test fails when the covered behavior is broken.
- Check homepage navigation, collection URLs with combined search and category, both price sorts, empty results, garment card details, product details, and sold-out sizes. In the browser, verify that collection controls update results immediately, clearing the search preserves the other selections, shared URLs and reloads restore selections, and **Back** returns to the previous page.
- For O5, fetch `/` and `/bag` and check for a 200 response and all three headings and descriptions in order. In the browser, check placement against the mockups and confirm that the strip is visible with items in the bag and after removing the last item.
- Check registration, unconfirmed and incorrect sign-in, checkout return, and sign-out. Use the browser for the email link and for bag persistence across refresh and sign-in.
- For A3, fetch `/account` to verify sign-in is required and check the profile, empty state, and two most recent own purchases with test-created orders. Check the standard and checkout sign-in destinations through `/api/auth/sign-in`. In the browser, compare desktop and mobile against the My account mockup and verify the order links and sign-out.
- For A4, check that signed-out access redirects and that shoppers without a saved profile see their latest own order values or blank fields. Through the profile handler, save a test profile, clear the phone, and submit a blank name. Fetch both account pages to verify the saved values and confirm that the order retains its original details. Check navigation and layout in the browser.
- For A5, use a test-created shopper to verify a successful email change request, the current address before confirmation, and rejection of an address already in use. Complete the confirmation by email in the browser and verify sign-in and both account pages with the new address.
- For A6, fetch the private page and use the address handlers to add, edit, and delete test-created addresses. Check both Swedish postcode formats, international postcodes and optional regions, validation errors, list order, empty state, and that edit or delete is unavailable to another shopper. Verify that an existing test order retains its delivery details. In the browser, check both entry links, desktop and mobile layout, form cancellation, and deletion confirmation.
- Check bag quotes, successful order placement, missing address fields, and insufficient stock with no partial order or stock changes. Check the confirmation snapshot and access to another shopper's order.
- Check that My orders shows only the signed-in shopper's orders in newest-first order, including the four status windows. Use orders with controlled placement times to test the thresholds without waiting.
- Load test configuration through Vite's `loadEnv`. Use the configured test customer for sign-in and isolate test-created records with `test-…` names. Remove only records created by the test in `afterAll`.

## Out of scope

Real payments and fulfillment, shipping fees and delivery options, order confirmation emails, password reset, choosing saved addresses in checkout, default addresses, custom address labels, checkout autofill from the personal profile, wishlists, and an admin panel.

My account defers Wishlist and Manage your details until their features are available. Links from the contact and care sections are deferred until those destinations exist.

## Open questions

None for stage 1. Catalog chooses the launch garments, prices, photos, fit descriptions, and starting stock.

## To add in a new grill-me

Footer
Wishlist-page
Contact-form
Ta bort piece från shopping bag
Lägg till tillbaka knapp på product details
Implementera wishlist
Implementera fler collections?
Sign in i footer ska inte synas när man är inloggad?
Skapa komponent på HomePage & ShoppingBag med complimentary delivery, thoughtful returns och personal assistance
