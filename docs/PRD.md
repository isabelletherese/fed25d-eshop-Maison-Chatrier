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
- [ ] Select **Add address**, see Sweden as the fixed country, and enter a recipient name, street address, and city. Save with the phone field blank. See a confirmation and the new card with its country at the top of the list.
- [ ] Save a Swedish address using either `123 45` or `12345`. A request to create or edit an address outside Sweden returns 400. Only Swedish addresses appear in the address book.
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
| POST   | `/api/account/addresses`        | Country, recipient name, street address, city, region and phone if provided, required Swedish postcode             | Signed-in shopper              | 201 address saved, 400 invalid fields, 401 sign-in required                                                                    |
| PATCH  | `/api/account/addresses/[id]`   | Address ID, country, recipient name, street address, city, region and phone if provided, required Swedish postcode | Signed-in shopper              | 200 address updated, 400 invalid fields, 401 sign-in required, 404 address unavailable to shopper                              |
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
- For A6, fetch the private page and use the address handlers to add, edit, and delete test-created addresses. Check both Swedish postcode formats, rejection of foreign addresses, validation errors, list order, empty state, and that edit or delete is unavailable to another shopper. Verify that an existing test order retains its delivery details. In the browser, check both entry links, desktop and mobile layout, form cancellation, and deletion confirmation.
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


## Stage 2

Stage 2 adds paginated Algolia search, Stripe Embedded Checkout with test cards, Resend order confirmations, and a storefront update with new editorial and help pages, wide-screen hero framing, and product-specific details. The sections above record the Stage 1 scope. This addendum defines the behavior for Stage 2 where the two stages differ.

### Users and pages

| Who               | What they can do                                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitor | Browse, search, filter and sort the collection, manage a bag, place a test order as a guest, view its status in the checkout browser, and register or sign in. |
| Signed-in shopper | Shop with prefilled checkout details, view their own orders, resend confirmations for paid orders, and manage their profile and saved addresses. |

| URL                         | What it shows                                                                                                | Who can see it               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `/collection` | Paginated collection with name search, category filtering, and price and name sorting. The URL preserves the current view. | Everyone |
| `/checkout` | Order review, Swedish delivery address form, and Stripe Embedded Checkout in test mode. Guests see the shared account link. Signed-in shoppers can choose to save their shipping address as preferred. | Everyone |
| `/orders/[id]` | Private confirmation with the saved order details, current payment status, and a message if the requested preferred-address update failed. | Signed-in owner or guest with the order cookie |
| `/orders` | My orders, with purchases, statuses, and **Send again** on eligible orders. | Signed-in shoppers |
| `/savoir-faire` | How a garment takes shape, illustrated with atelier imagery. | Everyone |
| `/our-story` | The brand's vision for a timeless wardrobe. | Everyone |
| `/delivery-and-returns` | Swedish delivery, packaging, and returns information. | Everyone |
| `/care-guide` | General garment care and storage advice. | Everyone |
| `/faq` | Expandable answers to common shopping and care questions. | Everyone |

### User story additions

These criteria describe Stage 2 changes to the storefront, search, availability, checkout, and confirmation. A2 also applies when a guest chooses to sign in from checkout. Order history shows saved payment status separately from the simulated fulfillment progression for completed purchases.

**Catalog (Products)**

**C1. Discover the boutique**
As a shopper on a wide screen, I want to see the full homepage film, so that I can see the intended framing.

- [ ] Open the homepage at 1301, 1440, and 1920 px. See the full film frame edge to edge in 16:9. At 1300 px and below, see the existing framing.
- [ ] Pause and resume the silent looping film using the lower-right control. Select **Explore the collection** on the lower left and arrive at `/collection`.
- [ ] Block the film request and see the existing poster. Also see the poster while the film loads or with reduced motion enabled.

**C2. Browse the collection**
As a shopper, I want to search, filter, sort, and page through the collection, so that I can find garments without submitting a form.

- [ ] Open the collection with no selections and see four garments on the first page in curated order. Use **Previous** and **Next** and see **Page X of Y**.
- [ ] Select **Outerwear** and type `CoAt`. Product-name search supports word prefixes and typo tolerance. Results update after roughly 300 ms of typing. Category and sort changes apply immediately.
- [ ] Choose price ascending, price descending, name A–Z, or name Z–A. The selected order applies across page boundaries. Equal prices retain curated order.
- [ ] Change the query, category, or sort on page 2. The URL updates, replaces the current history entry, and resets the page to 1. A page change adds a history entry. Reload, open a shared URL, or go Back after a page change and see the corresponding query, category, sort, and page.
- [ ] Search for a name with no matches and see the empty state with the controls still selected. If search is unavailable, see an error with a retry option and the same selections. Product links and checkout remain usable.

**C3. Choose an available size**
As a shopper, I want to see how a garment looks and fits and which sizes are available, so that I can choose a piece confidently.

- [ ] Open a garment and see photos, a fit description, one color, a price in SEK, and sizes XS–L.
- [ ] Open the launch garment with a sold-out size and verify that size is marked sold out and cannot be added.
- [ ] Open a product whose last unit of a size is reserved and see that size disabled as **Temporarily unavailable**. After expiry and reload it is selectable again. After payment reduces stock to zero, it is **Sold out**. The product stays in the collection without a stock label.
- [ ] Select an available size and add it to the bag.

**C4. Discover Savoir-faire**
As a visitor, I want to see how a garment takes shape, so that I can understand the work behind it.

- [ ] Open **Inside the atelier** on Home or **Savoir-faire** under **The Maison** in the footer and arrive at `/savoir-faire`. The Home feature follows the Home mockup and reuses the worktable image from the destination.
- [ ] Read short English sections on materials, patternmaking, sewing, and finishing. See two photorealistic illustrative images in the boutique's muted palette, one of an atelier worktable and one of fabric and stitching.
- [ ] See image and text side by side on desktop and stacked with the image first on mobile.

**C5. Read Our story**
As a visitor, I want to learn what guides Maison Chatrier, so that I can understand the point of view behind the collection.

- [ ] Reach `/our-story` from **The Maison** beside **Collection** in the main navigation, **Our story** under **The Maison** in the footer, or **Explore our story** in the editorial block shown in the Collection mockup.
- [ ] Read English copy on the brand vision, silhouette, proportion, timelessness, and a wardrobe designed to be worn and cared for over time. Sustainability is described as an ambition for long use. Leave founding dates, founder names, manufacturing locations, certifications, and environmental measurements out of the example copy.

**C6. Find delivery and return information**
As a shopper, I want to find the delivery and return terms while browsing or reviewing my bag, so that I know what service the boutique describes.

- [ ] Reach `/delivery-and-returns` from **Client services** in the footer or from inside the product page's **Delivery & returns** disclosure.
- [ ] Follow **Complimentary Delivery** or **Thoughtful Returns** on Home and Shopping bag to the matching section of the page.
- [ ] Read about complimentary shipping within Sweden, signature packaging, and the boutique's stated 30-day return window. See that delivery is limited to Sweden.

**C7. Find garment care guidance**
As a shopper, I want to find general garment care advice, so that I can look after my pieces.

- [ ] Reach `/care-guide` from **Client services** in the footer, **Discover how to care for your Maison pieces** on My account, or from inside the product page's **Care & craftsmanship** disclosure.
- [ ] Read guidance on airing, storage, and care for wool and knits. If the general advice differs from a garment's label, follow the garment's label.

**C8. Find answers to common questions**
As a visitor, I want short answers to common shopping questions, so that I can find help without searching several pages.

- [ ] Reach `/faq` from **Client services** in the footer. See questions about delivery, returns, guest checkout, order confirmations, and care, with links to the relevant pages for more detail.
- [ ] See questions closed on arrival. Use the keyboard to open and close a question. Open a second question while the first stays open.
- [ ] See thin dividers and plus and minus controls in one column, using the product disclosures as the visual reference.

**C9. Read a garment's composition and care details**
As a shopper, I want information specific to the garment I am viewing, so that I can understand its composition and how to care for it.

- [ ] Open two different products and see each garment's own text under **Details & composition** and **Care & craftsmanship**.
- [ ] Open a product with one empty field and see the existing unavailable message in that section. The other section still shows its saved text when available.

The five information pages use the shared storefront header and footer, a light background, serif headings, and the existing spacing. Our story, Delivery & returns, Care guide, and FAQ use a readable text column. Each new destination is available without signing in. An unknown page URL shows the storefront's existing not-found page.

**Accounts (Customers)**

**A7. Receive an order confirmation email**
As a shopper with a paid order, I want an email with my purchase details, so that I can keep a record of the order.

- [ ] Complete a test payment as a signed-in shopper. Receive one automatic email at the address saved on the order with the order number, products, sizes, quantities, and paid total in SEK.
- [ ] Deliver the same payment event twice and observe one automatic email. If email sending fails, the order remains paid and stock sync is still attempted.

**A8. Send a confirmation again**
As a signed-in shopper, I want to resend a confirmation from My orders, so that I can recover a missing email.

- [ ] Select **Send again** beside **View order** on an own paid order and see confirmation when the email service accepts the send. It goes to the same stored recipient even if the account email has changed.
- [ ] Submit from two tabs at once. One attempt starts and the other reports that a send is in progress. Try again within a minute of a successful send and see the remaining wait. The action is available only for the signed-in shopper's own paid orders.
- [ ] If the send fails or its outcome is uncertain, see a message that explains the outcome and allows another attempt. Retrying an uncertain send within the provider's idempotency window resumes the same attempt.

**A9. Choose a preferred shipping address**

As a signed-in shopper, I want to choose a preferred saved address in **Address book**, so that checkout fills in the address I use most often.

- [x] With exactly one saved Swedish address, see its **Preferred address** checkbox checked and disabled. Add a second Swedish address and see the first remain checked with its checkbox enabled. Reload to verify the choice is saved.
- [x] Check another address. It becomes preferred, the previous checkbox clears, and both addresses stay in the address book. With two or more addresses, uncheck the preferred address to clear the preference.
- [x] Open checkout with multiple Swedish addresses and see the preferred address prefilled and editable. Clear the preference or delete the preferred address and reopen checkout. When exactly one Swedish address remains, checkout prefills it. With zero or multiple addresses and no preference, the shipping address starts blank.
- [x] Request a preference change for an address belonging to another shopper. The API returns 404 and the saved preference stays the same.

**Orders**

**O2. Pay for an order with a test card**
As a guest or signed-in shopper, I want to review my bag and enter a Swedish delivery address, so that I can pay in the shop.

- [ ] Checkout offers delivery within Sweden only. A request to `POST /api/orders` with a delivery country other than Sweden returns 400 and creates no order or payment session.
- [ ] See current prices and the total in SEK, enter the required delivery details, and open Stripe Embedded Checkout. Guests enter a contact email. Signed-in shoppers see the account email and saved name and phone. The preferred Swedish address is prefilled and remains editable. When there is no preferred address, checkout prefills the saved Swedish address if exactly one exists.
- [ ] Open payment for the last available unit in one browser. In a second browser, the affected product and size cannot be purchased, and the bag stays intact.
- [ ] Pay with a test card and open the confirmation. The order can show **Pending** while Stripe's payment event is being processed, then shows **Paid**. The successful checkout clears the bag.
- [ ] Leave the payment flow and return to the bag with its selections intact. When the Stripe session expires, the order shows **Cancelled** and the reserved units become purchasable again.
- [ ] If payment setup fails, see a readable message and keep the bag. When a timeout leaves the session outcome uncertain, retry payment setup for the same order.

**O3. View a private order confirmation**
As a shopper who placed an order, I want to see its current payment status, so that I know whether payment succeeded.

- [ ] Open the confirmation and see the saved order number, line items and total in SEK alongside the current payment status. Reloading the page leaves the status unchanged.
- [ ] Open another shopper's order or a guest order without its order-specific cookie and receive a 404 response. A guest can see the order in the browser that started checkout while the cookie is available.

**O6. Save a preferred address from checkout**

As a signed-in shopper, I want to save the shipping address I enter at checkout as my default, so that it is prefilled on my next order.

- [ ] Open checkout signed in and see **Save as my default shipping address** below **Phone number**, unchecked. Open checkout as a guest and verify the checkbox is absent.
- [ ] Enter a new shipping address, check the box, and pay. Address book shows the new address as preferred, retains the previous address, and prefills the new preference on the next checkout.
- [ ] Enter an existing saved address, check the box, and pay. The matching address becomes preferred without adding a duplicate.
- [ ] Pay with the box unchecked using either a new or existing address. The order uses the submitted address and Address book keeps the same entries and preference. Leaving payment before it succeeds also keeps the entries and preference unchanged.
- [ ] If saving the address fails after successful payment, see the paid order confirmation with a message that the default shipping address could not be updated. Address book keeps its previous entries and preference.

**O7. Show the account entry link at checkout**

As a new shopper, I want to create an account from checkout, so that I can return to my bag and finish checking out with that account.

- [ ] Open checkout as a guest and select **Sign in or create an account** in the Contact heading. The sign-in page offers **Create an account** and still allows existing shoppers to sign in. Guests can continue checkout directly.
- [ ] Create an account, confirm the email, and sign in. Return to checkout with the same bag and the available account details prefilled. Checkout fields typed before opening the account link are cleared.
- [ ] Try to sign in before confirming the email and see a prompt to confirm it first.

### API additions and changes

Proposed route names and response codes for the agreed behavior.

| Method | Route                           | Takes                                                                                                                | Who may call it                | Status codes                                                                                                                   |
| ------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| PATCH | `/api/account/addresses/[id]` | Address ID and a preference-only request with the checked state | Signed-in shopper | 200 preference saved, 400 invalid input, 401 sign-in required, 404 address unavailable to shopper, 409 cannot clear the only saved Swedish address |
| POST | `/api/orders` | Bag product-size IDs and quantities, checkout details, guest contact email where applicable, and optional preferred-address request for signed-in shoppers | Everyone | 201 pending order with payment session and confirmation URL, 400 invalid input, 409 insufficient stock, 503 payment service unavailable |
| GET | `/api/collection` | Query, category, sort, and one-based page | Everyone | 200 matching page and pagination data, 400 invalid input, 503 search unavailable |
| POST | `/api/stripe/webhook` | Raw Stripe event and Stripe signature | Stripe | 200 handled, 400 invalid signature, 500 order transaction failed |
| POST | `/api/orders/[id]/resend` | Order ID | Signed-in owner of a paid order | 200 accepted by email service, 401 sign-in required, 404 order unavailable, 409 not eligible or send in progress, 429 wait before resending, 503 send failed or unconfirmed |

### Touchpoints

| What                              | Who builds it | Who uses it | Agreement                                                                                                                                                                    |
| --------------------------------- | ------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checkout and payment | Orders | Catalog, Accounts | Read database prices and save the pending order, receipt snapshot, contact email, and reservation before creating a Stripe session. Use an order-specific idempotency key to recover an uncertain session creation. Show payment status from the database using account ownership or the guest cookie. |
| Reservation, stock, and payment commit | Catalog and Orders | Checkout, product page, webhook | Catalog is the Products role. Purchasable quantity is stock less active reservations. Orders and Catalog use the same transaction for the final stock check and reservation, and for the paid transition, stock deduction and reservation completion. Expiry cancels a pending order and releases its reservation. |
| Automatic order email | Accounts | Orders | After the paid transition commits, pass order ID. Accounts reads the stored recipient and purchase snapshot. It reports accepted, failed, or uncertain. Only the webhook execution that committed the transition calls Accounts. |
| Post-payment Algolia sync | Catalog | Orders | After the same commit, pass affected product and size IDs. Catalog reads current stock from Postgres and updates Algolia. A Resend failure leaves the Algolia attempt in place. Log provider failures and return 200. Catalog reruns the indexing script to reconcile any failed sync. |
| Search and initial indexing | Catalog | Collection | Build one Algolia record per product UUID from Postgres with storefront fields, sort attributes, and stock per size. Configure the primary index and sort replicas by script. Rebuilding removes obsolete records. |
| Order history and email eligibility | Orders and Accounts | Accounts | Orders supplies persisted payment status and order ownership. Accounts provides **Send again** for the shopper's own paid orders. An atomic per-order claim prevents concurrent sends. Use the saved success time for the minute limit and reuse the exact key and payload for uncertain attempts within Resend's 24-hour window. |
| Checkout prefill and order snapshot | Accounts | Orders | Supply the signed-in shopper's saved name, phone, and preferred Swedish address, or the only saved Swedish address when no preference exists. Checkout stores the submitted delivery details on the order. Address book edits leave existing order snapshots intact. |
| Checkout account entry | Orders | Accounts | Orders places the shared link in the Contact heading. Accounts uses the existing sign-in, registration, and confirmation flow with `/checkout` as the return destination. |
| Preferred address from checkout | Accounts | Orders | Orders records the signed-in shopper's selection with the pending order. On the first successful payment transition, Accounts uses the order owner's submitted shipping details to reuse or add the saved address and switch the preference atomically. Orders records the result for the confirmation page. A failed address update leaves payment paid and the address book unchanged. Repeat payment events do not apply the preference again. |
| Storefront information links | Catalog | Accounts, Orders, storefront | Catalog builds the public destinations and navigation. Coordinate the My account care link with Accounts and the Home and Shopping bag service links with Orders before editing those surfaces. Product links sit inside their existing disclosures so the headings still toggle the sections. |
| Garment descriptions | Catalog | Product page | Read `products.details_composition` and `products.care_craftsmanship` with the existing server-side product query. Include both fields in new database setups and preserve the texts already entered in Supabase. |

All provider calls use server-side adapters in `lib/integrations/`: `search.ts`, `payment.ts`, and `email.ts`. Call Resend through `fetch`. Set a timeout on each provider call, validate external inputs with Zod, and verify Stripe's webhook signature against the raw request body. Return 400 on signature failure and 500 on a failed order transaction so Stripe can retry. Duplicate deliveries that find an already-paid order return 200 without another stock deduction or provider call. Keep secrets server-only. Embedded Checkout uses Stripe's publishable test key.

Orders keeps a reservation while the outcome of Stripe session creation is uncertain, and retries with the same order and idempotency key. A confirmed session creation failure cancels the order and releases the reservation in one transaction. Catalog logs stock sync failures with order ID, affected product IDs, and error type, without secrets or customer data. Accounts records send outcomes separately from payment status.

On Vercel, configure each provider's environment variables and a Stripe webhook with its separate `STRIPE_WEBHOOK_SECRET`. Document local and Vercel setup, index rebuilding, and the email demo in `README.md`. List the variable names without values in `.env.example`. Obtain approval before adding libraries.

### Testing

Apply the existing Vitest and browser verification rules to the new behavior.

- For the storefront update, use Vitest against the dev server and fetch the pages by URL. Verify HTTP 200, expected content, and link destinations, using a signed-in session for the My account entry point. Check an unknown page URL for HTTP 404. Fetch two product pages backed by test-created products with distinct texts and verify the unavailable message for one empty field. Clean up the fixtures in `afterAll`. Observe each ticket's integration test fail with the covered behavior temporarily broken, then restore it and rerun.
- In the browser, compare Home, Collection, Product, My account, and Shopping bag with their mockups for the changed elements. Follow each new entry point and verify the new page layouts on desktop and mobile. Check FAQ keyboard operation and independent disclosure state. Verify the homepage film at 1300, 1301, 1440, and 1920 px, and recheck the mobile crop, poster, playback, and collection link. Record approved visual deviations and deferred elements. Run the tests, lint, and build.

- Check homepage navigation, product details, and garment cards. For C2 and C3, test search and category together, each sort across a page boundary, four items per page, empty results, shared URLs, and browser history. Verify prefix and typo matching, the search debounce, and immediate filter and sort changes. Rerun indexing against test products to check stable IDs and removal of obsolete records.
- Use two browser sessions to check the last-unit reservation, expiry, and successful payment. Verify missing fields, bag retention on interruption, confirmation ownership for accounts and guests, profile and address prefill, and a confirmed Stripe setup failure versus timeout and retry. Use test cards to verify the Embedded Checkout flow.
- Test invalid webhook signatures, repeat and concurrent event deliveries, and a failed order transaction. Verify a successful payment gives one stock deduction, one automatic confirmation attempt, and the matching Algolia update. Verify separately that Resend or Algolia failure leaves the order paid, and that Algolia is still attempted after a Resend failure. Test Algolia search with an invalid key and a timeout, then rerun the indexing script to verify reconciliation.
- Run the email integration tests through the app and a local Resend test server. Capture recipient, contents, paid total and idempotency key. Cover concurrent resends, the minute wait, another shopper's order, an unpaid order, and timeout followed by an identical retry. On Vercel, demonstrate one real confirmation email after a Stripe test-card payment. Use an account with the Resend account's address if no verified sending domain is available.

- For A9, update the preference through the address handler and fetch Address book and checkout to verify persistence, switching, clearing, and prefill. Check that changing another shopper’s address returns 404. In the browser, verify the checkbox on desktop and mobile and check checkout after deleting the preferred address.
- For O7, fetch guest checkout and follow the shared link into the existing sign-in and registration pages. Verify the return destination through the auth routes. In the browser, complete email confirmation and verify the return to checkout, bag retention, prefill, and continued guest checkout.
- For O6, submit test orders through `POST /api/orders` and complete or expire payment through `POST /api/stripe/webhook`. Fetch Address book, checkout, and the order confirmation to verify new and existing addresses, unchecked and expired orders, repeat payment events, and the paid confirmation after an address save failure. Use test-created rows only. In the browser, compare desktop and mobile checkout with the mockup, checking the approved shared link and checkbox placement, then complete a payment and confirm the next checkout prefill.

### Out of scope

Live payments and fulfillment, shipping fees and delivery options, password reset, an address picker for multiple saved addresses, restoring checkout fields after authentication, custom address labels, wishlists, and an admin panel.

The storefront update adds informational pages. Return processing, a contact service, and additional destinations shown in the mockups are outside this update.

### Open questions

- Delivery timings, return instructions, and contact details for the example service copy await a group decision.

- Confirm with the teacher whether a guest's checkout email, saved on the order and read server-side by Accounts, meets the recipient-source requirement. Automatic guest email depends on this answer. Guest payment, cookie-protected confirmation, and signed-in email can proceed.
- Decide how existing Stage 1 demo orders are represented when payment status is introduced. Send again is available only for orders confirmed as paid.
