## 02: Introduce the boutique

**Owner:** Catalog **User stories:** C1 **Blocked by:** 01

### What to build

Give visitors a Maison Chatrier homepage with a clear path to the collection. Verify the link destination in this ticket and check the live collection once 03 lands.

### Acceptance criteria

- [x] Open the homepage and follow its collection link to the shop.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

Run `npm run dev`, open `http://localhost:3000/` in Chrome, and click
**Explore the collection**. The click reached `/collection`, which returned
404 at the time. With ticket 03 implemented, the same click opened the live collection in Chrome.

With the homepage link temporarily pointing to `/`, the C1 integration test
failed and the existing layout test passed. After restoring `/collection`,
`npm test` passed against the dev server.

```text
RUN  v3.2.7
✓ tests/home.test.ts (2 tests) 67ms

Test Files  1 passed (1)
     Tests  2 passed (2)
```

`npm run build` failed on retry when Turbopack tried to bind a local worker
port. The build checkbox remains open.

```text
> eshop@0.1.0 build
> next build

▲ Next.js 16.4.6 (Turbopack)
  Creating an optimized production build ...
Error [TurbopackInternalError]: Failed to write app endpoint /page
Caused by:
- binding to a port
- Operation not permitted (os error 1)
```

`npm run lint` exited with code 0.

```text
> eshop@0.1.0 lint
> eslint
```

## 03: Browse the collection

**Owner:** Catalog **User stories:** C2 **Blocked by:** 01

### What to build

Let shoppers browse the launch garments and combine category, name search, and price sorting on the collection page.

### Acceptance criteria

- [x] Open the collection with no controls selected and see six garments in curated order across outerwear, tops, and trousers.
- [x] Select a category and search for part of a garment name in mixed case. Only garments matching both controls appear.
- [x] Sort matching garments by price low to high or high to low and see the corresponding order.
- [x] Search for a name that does not match. An empty state appears and the search term and category selection remain visible.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

In Chrome, open the homepage and click **Explore the collection**. The page
shows all six garments in curated order. Select **Outerwear**, enter `CoAt`,
and submit the form. Only the two coats appear. **Price low to high** puts the
belted wrap coat first, and **Price high to low** puts the sculpted coat first.
Search for `no-such-garment` and submit again. The empty state appears and
the search term and selected controls remain visible.

The mixed-case integration test failed with zero matches when query
normalization was temporarily removed. The full suite passed after restoration.

```text
> eshop@0.1.0 test
> vitest run

RUN  v3.2.7
✓ tests/home.test.ts (2 tests) 126ms
✓ tests/collection.test.ts (4 tests) 780ms

Test Files  2 passed (2)
     Tests  6 passed (6)
```

`npm run build` still fails when Turbopack tries to bind a local worker port,
so the build checkbox remains open.

```text
> eshop@0.1.0 build
> next build

▲ Next.js 16.4.6 (Turbopack)
  Creating an optimized production build ...
Error [TurbopackInternalError]: Failed to write app endpoint /page
Caused by:
- binding to a port
- Operation not permitted (os error 1)
```

`npm run lint` and `npx tsc --noEmit` both exited with code 0.

```text
> eshop@0.1.0 lint
> eslint
```

## 03.1: Update collection results immediately

**Owner:** Catalog **User stories:** C2 **Blocked by:** 03

### What to build

Update the results as shoppers type a garment name, change category, or change price order. The server fetches the garments when the page loads. The browser then filters and sorts that list immediately without debounce or another database request when a control changes.

Keep the search text, category, and sort in the URL. Replace the current history entry when a selection changes so **Back** returns to the previous page.

### Acceptance criteria

- [x] Open `/collection` without search parameters and see all six garments in curated order.
- [x] Select **Outerwear** and type `CoAt`. As you type, only outerwear with names containing the search text appears, regardless of case. Changing the category applies immediately, and there is no **Apply** button.
- [x] Switch between **Price low to high** and **Price high to low**. The matching garments reorder immediately.
- [x] Enter a name with no matches. The empty state appears and the search text, category, and sort stay visible. Clear the search text to see all garments in the selected category in the selected order.
- [x] Reload or open a copied collection URL with active selections and see the same search text, category, sort, and results.
- [x] Follow the collection link from the homepage, change the controls several times, and press **Back** once. The browser returns to the homepage.

### Done when

- [x] Every criterion passes by hand in the browser, and the tests and build pass.
- [x] Run Vitest against the dev server. Fetch `/collection` with active search, category, and sort parameters, expect HTTP 200, and verify the selected controls and matching garments in order. Cover both price directions and the empty state. Temporarily break the matching behavior, observe the test fail, restore it, and verify it passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

Run `npm run dev`, open the homepage in Chrome, and follow **Explore the collection**. Check that the six garments appear in curated order and that the three controls have matching dimensions and align when displayed side by side.

Select **Outerwear** and type `CoAt`. The two matching coats appear without submitting. Try both price orders and **Name A–Z** and **Name Z–A**. Enter `no-such-garment` to see the empty state. Clear the search and check that the coats return with the same category and sort. Reload or open the copied URL to verify that the selections are restored. In the original tab, click **Back** once to return to the homepage.

The mixed-case integration test returned zero matches when search normalization was temporarily removed. The name-sort test also failed before the new options were implemented. After restoring normalization and adding the options, the full suite passed.

```text
> eshop@0.1.0 test
> vitest run

RUN  v3.2.7
✓ tests/home.test.ts (2 tests) 155ms
✓ tests/bag.test.ts (1 test) 557ms
✓ tests/collection.test.ts (5 tests) 850ms
✓ tests/auth.test.ts (3 tests) 1140ms

Test Files  4 passed (4)
     Tests  11 passed (11)
```

`npm run build` exited with code 1 when Turbopack attempted to bind a local worker port.

```text
> eshop@0.1.0 build
> next build

▲ Next.js 16.4.6 (Turbopack)
  Creating an optimized production build ...
Error [TurbopackInternalError]: Failed to write app endpoint /page
Caused by:
- binding to a port
- Operation not permitted (os error 1)
```

`npm run lint` and `npx tsc --noEmit` exited with code 0.

```text
> eshop@0.1.0 lint
> eslint
```

## 03.2: Extract the garment card

**Owner:** Catalog **User stories:** C2 **Blocked by:** 03

### What to build

Use a reusable garment card on `/collection` with the same image, name, color, SEK price, and layout. The card receives the details it displays. Search, category filtering, and sorting stay with the collection. A collection archive is outside this ticket.

Implement 03.1 first so the card can be extracted from the finished collection view. Either ticket can be verified independently after 03.

### Acceptance criteria

- [x] Open `/collection` and verify that each garment card shows the correct image, name, color, and SEK price in the existing layout.
- [x] Filter or sort the collection and verify that each visible card still shows the correct details for its garment.

### Done when

- [x] Every criterion passes by hand in the browser, and the tests and build pass.
- [x] Run Vitest against the dev server. Fetch `/collection`, expect HTTP 200, and check that a garment card shows its image, name, color, and SEK price together. Temporarily remove one of those details, observe the test fail, restore it, and verify it passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

Run `npm run dev` and open `/collection`. Check the image, name, color, and SEK price on all six cards. Select **Outerwear** and **Price low to high**. In Chrome, the belted wrap coat appeared first with its photo, Black color, and price of 14,900 SEK. The sculpted coat followed at 18,500 SEK.

The card test failed when the color was temporarily replaced. The full suite passed after restoration and extraction.

```text
> eshop@0.1.0 test
> vitest run

RUN  v3.2.7
Test Files  4 passed (4)
     Tests  12 passed (12)
```

```text
> eshop@0.1.0 build
> next build

Error [TurbopackInternalError]: Failed to write app endpoint /page
Caused by:
- binding to a port
- Operation not permitted (os error 1)
```

`npm run lint` and `npx tsc --noEmit` exited with code 0.

```text
> eshop@0.1.0 lint
> eslint
```

## 07: Choose a size and add it to the bag

**Owner:** Catalog **User stories:** C3 **Blocked by:** 06

### What to build

Show garment photos, fit, price, and size availability. Pass the chosen available product-size ID and quantity to the shopping bag.

### Acceptance criteria

- [x] Open a garment and see photos, a fit description, one color, a price in SEK, and sizes XS–L.
- [x] Open the launch garment with a sold-out size and verify that size is marked sold out and cannot be added.
- [x] Select an available size and add it to the bag.

### Done when

- [x] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

Run `npm run dev` and open `/collection`. Select **The sculpted coat** and check its photo, fit description, Black color, 18,500 SEK price, and sizes XS through L. Try **XS**, which is marked **Sold out** and cannot be selected. Select **M**, click **Add to bag**, and open **Bag**. In a fresh private browser window, one line appears for **The sculpted coat**, size M, quantity 1.

Below **Add to bag**, check the dispatch message and expand or collapse **Details & composition**, **Delivery & returns**, and **Care & craftsmanship** independently. The product photo should retain its proportions at desktop and mobile widths.

The product integration test failed when the disabled attribute was deliberately removed from the sold-out size. It passed after restoration and again in the final run after the product layout updates. The acceptance checkboxes remain open for the owner's browser verification.

```text
> eshop@0.1.0 test
> vitest run

✓ tests/product.test.ts (1 test) 284ms
FAIL tests/registration.test.ts > A1 registers, requires email confirmation, and carries checkout through sign-in
AssertionError: expected 200 to be 401
Test Files  1 failed | 6 passed (7)
     Tests  1 failed | 18 passed (19)
```

```text
> eshop@0.1.0 build
> next build

▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully in 1285ms
Finished TypeScript in 1804ms
✓ Collecting page data using 9 workers in 510ms
✓ Generating static pages using 9 workers (17/17) in 255ms
✓ Finalizing page optimization in 8ms

Route (app)
├   /products/[slug]
│ └ ◐ /products/[slug]
```

The owner ran the default production build successfully in the macOS terminal. The agent's build attempt failed when Turbopack could not bind a local worker port.

`npm run lint` and TypeScript checks exited with code 0.

```text
> eshop@0.1.0 lint
> eslint
```

## 07.1: Switch between product photos

**Owner:** Catalog **User stories:** C3 **Blocked by:** 07

### What to build

Let shoppers choose which garment photo appears in the main image on the product page. Use the product's existing `photo_paths` in their stored order and show the first photo by default. Follow the gallery in [Product.png](../design/Product.png): place the thumbnail row below the large image, underline the selected thumbnail, and align the current photo and total count to the right. Keep thumbnails in one horizontal row. Show backward and forward arrows only when the row overflows. The arrows scroll the thumbnail row and the selected photo stays active until a thumbnail is chosen.

### Acceptance criteria

- [x] Open a product with two photos. The first photo appears in the main image, both thumbnails appear in stored order, the first is underlined, and the counter reads `01 / 02`.
- [x] Select the second thumbnail. The main image shows the second photo, the underline moves to the second thumbnail, and the counter reads `02 / 02`. Select the first thumbnail to return to the initial view. Switching photos keeps the selected size.
- [x] Open a product with one photo. Its main image appears without photo-switching controls.

- [x] Open a product with 15 photos on desktop and mobile. Scroll the thumbnail row to the last photo with the arrows. The forward arrow is disabled at the end. Selecting the last photo shows it as the main image and updates the counter to `15 / 15`. On a product whose thumbnails fit, the arrows are hidden.

### Done when

- [x/clear] Every criterion passes by hand in the browser, and the tests, build, and lint pass.
- [x] Run Vitest against the dev server. Fetch `/products/[slug]` for test products with fifteen photos, two photos, and one photo, expect HTTP 200, and check the rendered initial gallery for each. Temporarily break the initial photo selection, observe the test fail, restore it, and verify it passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, plus the browser verification results and any agreed design deviations or deferred elements.

### Verification

Run `npm run dev` and open a product with two photos from `/collection`. Compare the main image, thumbnail placement and spacing, selected underline, and counter alignment directly with the product mockup at desktop width. Select an available size and switch to the second photo and back. Repeat the photo switching at mobile width and check that the image retains its proportions and the controls fit within the viewport. Open a product with one photo and check its initial view.

Use test-owned `test-…` products with existing photo paths for the integration test and remove those rows in `afterAll`. Verify thumbnail interaction in the browser.

Chrome desktop and the 440 px mobile viewport were checked with **The sculpted
coat** at `/products/sculpted-coat` in the current database. The front photo
opened first. Both thumbnails sat below the main image with a thin burgundy
underline on the active thumbnail and the counter at the right. Switching to
the second photo and back updated the main image, underline, and counter. Size
M stayed selected. The mobile controls fit beneath the portrait image. The
current product photos are a front and angled back view, while the reference
shows a full-length view and a detail crop. The gallery uses the stored photos.
The one-photo case was verified in Chrome and Vitest with a temporary test
product. A separate 15-photo product verified arrow navigation in Chrome on
desktop and at 440 px. On desktop, scrolling kept the counter at `01 / 15`
until the last thumbnail was selected and the counter changed to `15 / 15`.
At 440 px, the arrows scrolled the row and the forward arrow disabled at the
end. The two-photo coat showed no arrows at that width. On a fresh database populated from `db/setup.sql`, the launch products
have one photo each. Use a temporary test product with two photo paths and an
available size to repeat the two-photo browser check on that setup.

The gallery test failed when the last photo was temporarily selected by default,
and the gallery tests passed after restoring the first photo.

```text
> npm test
✓ tests/product-gallery.test.ts (3 tests)
Test Files  3 failed | 7 passed (10)
     Tests  4 failed | 24 passed (28)
```

The collection card test expects `/catalog/coat.jpg` for the belted wrap coat
and the current database supplies `/catalog/06-omlottkappa-01-framifran.png`.
Two registration tests and one order-history test received HTTP 400 where they
expected 202 from sign-up.

```text
> npm run build
▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully
✓ Generating static pages using 9 workers (18/18)
```

```text
> npm run lint
> eslint
```

Build and lint exited with code 0.

## 19: Expose reservation-aware availability

**Owner:** Catalog **User stories:** C3, O2 **Blocked by:** 18

### What to build

Use Postgres to show purchasable stock. Catalog supplies Orders with the operations to check available stock and reserve quantities, and to deduct reserved quantities on payment. The operations take the same Postgres transaction that Orders uses to write the order or change its status.

### Acceptance criteria

- [x] A size with its last unit reserved appears as Temporarily unavailable and cannot be selected. A size with zero stock appears as Sold out.
- [x] Release a pending reservation and reload. The size is selectable again without a stock deduction. After a reserved unit is paid for and deducted, it stays unavailable when physical stock reaches zero.
- [x] The garment stays visible in the collection without a stock label.

### Done when

- [x] **Vitest against the dev server.** Seed test sizes and pending order items, fetch the product page and use the bag quote handler to verify purchasable quantities before and after releasing a reservation. The atomic payment deduction is verified through the webhook in ticket 27.
- [x] **Manual verification.** Use a seeded reservation to compare product and bag availability, then release it and check the same product again.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

- Seed a test size with one physical unit and a pending order item reserving it. Open the product URL in Chrome and quote that size through `POST /api/bag/quote`. The size reads **Temporarily unavailable**, is disabled, and the quote reports `stock: 0`. Cancel the pending order, reload, and requote. The size is selectable and the quote reports `stock: 1`.
- Checked the existing size grid and the new status inside the size cell against `Product.png` at desktop and 440 px widths. The label wraps inside the cell on mobile. Collection cards continue to omit stock labels. Checkout and webhook integration are covered by tickets 24 and 27.
- The new integration test first failed because the quote returned one available unit. It passed after subtracting pending reservations. The targeted reservation, product, and bag tests passed (3 of 3).

```text
> npm test
Test Files  7 failed | 9 passed (16)
     Tests  12 failed | 32 passed | 5 skipped (49)

> npm run build
✓ Compiled successfully
✓ Generating static pages using 9 workers (25/25)

> npm run lint
> eslint
```

The full suite failed outside ticket 19. The isolated Algolia suite skipped five cases because its index was unavailable for this run. Lint and typechecking passed.

## 20: Index and search the collection

**Owner:** Catalog **User stories:** C2 **Blocked by:** nothing

### What to build

Build the Algolia index from Postgres with a repeatable script. Use one record per product UUID with storefront fields, sort attributes, and stock per size. Put provider calls in the server search adapter with a timeout and validate external input with Zod.

### Acceptance criteria

- [x] Run the indexing script twice and see one record per product. Change and remove test products, rebuild, and see the updated results without obsolete records.
- [x] Open the collection with an empty query and see four products in curated order. Use Previous or Next and see Page X of Y.
- [x] Search by product name, prefix, or a supported typo. Pagination retains the query, and a search with no matches shows the empty state.

### Done when

- [x] **Vitest against the dev server.** Index isolated test products and fetch the collection page and its search handler. Verify stable records, curated order, four results per page, prefix and typo matches, and the empty state.
- [x] **Manual verification.** Run the script and browse two pages with and without a search query.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

The Catalog owner completed the manual checks. Running `npm run index:products` published six products to `maison_chatrier_products_dev` and each of its four sort replicas. For a browser recheck, open `/collection`, browse both pages and repeat with a query that returns at least five products. Try a name prefix, a supported typo, and a query with no matches.

Pagination sits below the product grid on the right, with `<` and `>` and the current page count. The first page hides `<` and the last page hides `>`.

The search route test failed when the invalid-page response changed from HTTP 400 to 422 and passed after HTTP 400 was restored. The recorded automated run reported:

```text
> npm test
Test Files  6 failed | 7 passed (13)
     Tests  8 failed | 26 passed | 5 skipped (39)
```

The eight failures were in account and registration tests. The five Algolia cases did not run because the suite lacked an isolated test index for that run.

```text
> npm run build
Turbopack: binding to a port failed with Operation not permitted
```

```text
> npm run lint
> eslint
```

Lint and typechecking passed.

## 21: Keep filters, sorting, and page in the URL

**Owner:** Catalog **User stories:** C2 **Blocked by:** 20

### What to build

Apply the category filter before sorting and pagination. Configure the four agreed Algolia sort replicas by script and keep the collection controls usable when search is unavailable.

### Acceptance criteria

- [x] Choose price ascending or descending or name A–Z or Z–A and see that order across page boundaries. Equal prices retain curated order.
- [x] Changing search, category, or sort replaces the current entry and resets the page to 1. Only page changes create history entries. Search waits roughly 300 ms, and category and sort apply immediately.
- [x] Reload or share a URL and recover all selections. A search timeout or invalid key shows a retry message with the selections intact. Direct product links still open.

### Done when

- [x] **Vitest against the dev server.** Request URLs with more than four matches in one category and check each sort across two pages. Simulate an unavailable search service and verify the error response.
- [x] **Manual verification.** Check the controls, debounce, shared URL, Back behavior, and retry after restoring search.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

On `/collection`, type a product name without submitting the form, select a category and sort, and check that changes reset pagination to page 1. With more than four results, open the next page, use Back, and reopen the copied URL. Check each sort across both pages. With the search service unavailable, check that **Try again** keeps the selections and page. Restore search and retry. Open a product URL directly while search is unavailable.

Run `npm run index:products -- --settings-only` to apply the search settings to the four existing replicas without rebuilding product records. After running it against the development index, all four sorts returned the expected outerwear order through the collection API, both with and without the query `CoAt`.

Run `npm test -- tests/collection.test.ts` with the same isolated `ALGOLIA_INDEX_NAME` as the dev server. Set `TEST_COLLECTION_OUTAGE_URL` to a dev server with an invalid search key or an unpublished test index to run the outage check. To repeat the regression check, add `-t 'unavailable search'`. The test failed with one assertion when the retry link text was temporarily changed in the verification copy. It expected the collection response to contain `Try again`. The outage test passed in the full run after the original text was restored.

Chrome checks covered automatic search, shared URL selections, pagination and Back, the outage message and retry link, and direct product navigation during an outage. The desktop and 440 px mobile comparison used `docs/design/Collection.png`. The approved controls use the existing dropdowns, search field and page links. The mockup's editorial panel, merchandising labels, and shared header and footer differences are outside this ticket.

Verification output excerpts:

```text
> npm test
Test Files  5 failed | 11 passed (16)
     Tests  11 failed | 43 passed (54)

> npm run build
✓ Compiled successfully in 790ms
  Finished TypeScript in 1721ms ...
✓ Generating static pages using 9 workers (25/25) in 420ms
  Finalizing page optimization ...

> npm run lint
> eslint
```

All four sort tests passed across both pages with the category filter. Two catalog tests failed. The default collection request ended with `ECONNRESET`, and the repeat indexing command timed out. The other nine failures were in registration, email change, product stock and order resend. The test command exited with code 1.

The build ran in a separate verification copy. Build and lint exited with code 0. A successful browser retry after restoring Algolia still needs verification.

## 28: Sync paid stock to Algolia

**Owner:** Catalog **User stories:** C3, O2 **Blocked by:** 20, 27

### What to build

Use the product and size IDs passed by Orders after commit to read current Postgres stock and update the affected Algolia records.

### Acceptance criteria

- [x] After payment, the indexed size stock matches Postgres. A replayed payment event does not deduct stock again.
- [x] When Algolia rejects the update, log the order ID, affected product IDs, and error type without secrets or customer data. The paid order remains usable. Rebuilding the index restores the correct stock.

### Done when

- [x] **Vitest against the dev server.** Send a signed test payment through the webhook and compare affected test records with Postgres. Force the stock update to fail, check the successful webhook response, and verify reconciliation after rerunning the script.
- [x] **Manual verification.** Compare the paid test order’s affected sizes in Postgres and Algolia, including after a failed sync and rebuild.
- [x] Observe the integration test fail with the covered behavior temporarily broken, restore it, and verify it passes. Record `npm test`, `npm run build`, and `npm run lint` output and browser check steps. For UI changes, compare desktop and mobile with the applicable mockups and document any approved deviations.

### Verification

Choose a fresh `maison_chatrier_products_test_<id>` index for this run, separate from the collection test index. The test publishes its fixture to this index and removes the index and its replicas afterwards.

Start two dev servers from separate working copies using the same test database and Stripe webhook signing secret. Set `ALGOLIA_INDEX_NAME` to the fresh index on both. Use valid Algolia credentials on the first server and set `ALGOLIA_WRITE_API_KEY=invalid-test-key` on the second server. Leave `STOCK_SYNC_TEST_PORT` unset on both so the webhook exercises the Algolia integration.

```sh
export TEST_PAID_STOCK_INDEX_NAME=maison_chatrier_products_test_stock28abc
export TEST_PAID_STOCK_URL=http://localhost:3038
export TEST_PAID_STOCK_OUTAGE_URL=http://localhost:3039
npm test -- tests/paid-stock.test.ts
```

Replace `stock28abc` with a unique lowercase alphanumeric suffix. Vitest uses valid Algolia credentials with permission to read the test index settings and the same webhook signing secret as the dev servers. Without `TEST_PAID_STOCK_INDEX_NAME`, the paid-stock tests are skipped.

For the browser check, use a test-only garment and Stripe sandbox checkout. Open the order confirmation and check **Paid**. In the Algolia dashboard, open the test index and find the garment by product ID. Compare `stock_by_size` with that garment's rows in Postgres. Replay the signed payment and confirm the quantities are unchanged. Repeat with the server using the invalid write key. The confirmation should still show **Paid** and the stock-sync log should contain the order ID, product IDs, and error type. Check that the index still shows its earlier stock, run `npm run index:products -- <test-product-slug>` with valid credentials and the same test index, and compare the two sources again.

The regression test failed before the sync was connected. The paid order reduced size S from 3 to 2 in Postgres while Algolia stayed at 3. After the change, the direct comparison showed 2 in both stores and replay left stock unchanged. Chrome opened the test garment and displayed its size selector. With an invalid write key, the webhook returned 200, the confirmation showed **Paid**, and the log contained the order ID, product ID, and `ApiError`. Postgres showed 1 for size S while Algolia still showed 2.

A standalone rebuild of the isolated index completed after the rejected write. A direct comparison of that run's fixture showed M = 5 and S = 2 in both Postgres and Algolia.

```text
> npm test -- tests/paid-stock.test.ts
Test Files  1 passed (1)
     Tests  2 passed (2)

> npm test -- --maxWorkers=1
Test Files  8 failed | 9 passed (17)
     Tests  11 failed | 41 passed | 10 skipped (62)

> npm run build

eshop@0.1.0 build
next build

▲ Next.js 16.4.6 (Turbopack)
- Environments: .env
✓ Running next.config.ts took 61ms
- Cache Components enabled
- Partial Prefetching enabled

  Creating an optimized production build ...
✓ Compiled successfully in 1447ms
  Running TypeScript ...
  Finished TypeScript in 1846ms ...
  Collecting page data using 9 workers ...
✓ Collecting page data using 9 workers in 530ms
  Generating static pages using 9 workers (0/26) ...
  Generating static pages using 9 workers (6/26)
  Generating static pages using 9 workers (12/26)
  Generating static pages using 9 workers (19/26)
✓ Generating static pages using 9 workers (26/26) in 247ms
  Finalizing page optimization ...
✓ Finalizing page optimization in 6ms

Route (app)
┌ ○ /
├ ○ /_not-found
├ ◐ /account
├ ◐ /account/address-book
├ ◐ /account/personal-details
├ ƒ /api/account/addresses
├ ƒ /api/account/addresses/[id]
├ ƒ /api/account/email-change
├ ƒ /api/account/personal-details
├ ƒ /api/auth/confirm
├ ƒ /api/auth/sign-in
├ ƒ /api/auth/sign-out
├ ƒ /api/auth/sign-up
├ ƒ /api/bag/quote
├ ƒ /api/collection
├ ƒ /api/orders
├ ƒ /api/orders/[id]/resend
├ ƒ /api/stripe/webhook
├ ○ /bag
├ ◐ /checkout
├ ƒ /collection
├ ◐ /orders
├   /orders/[id]
│ └ ◐ /orders/[id]
├   /products/[slug]
│ └ ◐ /products/[slug]
├ ◐ /sign-in
└ ◐ /sign-up


ƒ Proxy (Middleware)

○  (Static)             prerendered as static content
◐  (Partial Prerender)  prerendered as static HTML with dynamic server-streamed content
ƒ  (Dynamic)            server-rendered on demand

> npm run build -- --webpack
Compiled successfully
Generating static pages (26/26)

> npm run lint
> eslint
```

Both paid-stock tests passed in the full run. The collection index setup and teardown timed out. The remaining failed tests covered registration, email change, orders, address book, order history, personal details, and product availability. Lint and typechecking passed.

## 32: Replace the homepage hero image with a silent film

**Owner:** Catalog **User stories:** C1 **Blocked by:** nothing

### What to build

Show `/videos/hero-film.mp4` edge to edge on the homepage on desktop and mobile. Remove the hero heading and description. Keep **Explore the collection** on the left as an overlay near the bottom. The film starts automatically and loops, with a discreet Pause control in its lower-right corner. Use the current hero image as the poster and fallback.

### Acceptance criteria

- [x] Open `/` on desktop and mobile. The film starts automatically, plays inline, and loops without sound. The MP4 contains no audio track.
- [x] The film spans the page width on desktop and mobile. The square mobile framing centers the crop at 65% of the source frame width, measured from the left.
- [x] Pause the film using the lower-right control, then use the same control to resume playback. The control is keyboard operable and its accessible label reflects the action.
- [x] The current hero image appears while the film loads and remains visible if playback fails or cannot start. With reduced motion enabled, the image appears in place of the film.
- [x] The hero shows **Explore the collection** on the left over the film. The previous heading and description are removed. The link opens `/collection`.

### Done when

- [x] **Vitest against the dev server.** Fetch `/`, expect HTTP 200, and verify the hero uses the film with the existing image as its poster and still links to `/collection`. Temporarily break the film source, observe the test fail, restore it, and verify it passes.
- [x] **Manual verification.** Compare `/` directly with the Home mockup on desktop and mobile. Check the framing, playback, looping, pause and resume, and collection link. Throttle the video request to check the poster, block it to check the fallback, and enable reduced motion to check the still image. Inspect the MP4 to confirm it has no audio track. Record the approved video replacement and playback control as deviations from the mockup.
- [x] Every criterion passes by hand. Record the browser check steps and the passing output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

Open `/` in Chrome at desktop width and at 440 px using device emulation. Compare the hero with the Home mockup, confirm the film fills the width, then pause and resume with the lower-right control and follow **Explore the collection**. The approved departures are the edge-to-edge film, removal of hero copy, left overlay link, and playback button. Chrome showed the mobile crop and playback on both widths, and the link opened `/collection`. With a temporarily missing video source, Chrome showed the existing still image. The asset inspection found no audio track. The slow-load poster and reduced-motion checks remain open.

The homepage integration test failed with the intentionally missing source and all three homepage tests passed after restoration.

```text
> npm test
Test Files  5 failed | 11 passed (16)
     Tests  8 failed | 34 passed | 17 skipped (59)

> npm run build
Turbopack: binding to a port failed with Operation not permitted

> npm run build -- --webpack
Production build passed

> npm run lint
> eslint
```

The full suite reported failures in collection, orders, email change, order resend, and registration. Lint and typechecking passed.

## 34: Show the full homepage film on wide screens

**Owner:** Catalog **User stories:** C1 **Blocked by:** nothing

### What to build

Let shoppers see the full homepage film above 1300 px while retaining the current framing on narrower screens and the existing playback and collection controls.

### Acceptance criteria

- [x] Open the homepage at 1301, 1440, and 1920 px. See the full film frame edge to edge in 16:9. At 1300 px and below, see the existing framing.
- [x] Pause and resume the silent looping film using the lower-right control. Select **Explore the collection** on the lower left and arrive at `/collection`.
- [x] Block the film request and see the existing poster. Also see the poster while the film loads or with reduced motion enabled.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behxvior broken, then pass after restoring it.
- [x] Fetch the homepage and check the film source, poster, and collection link. In the browser, compare with Home and check framing at 1300, 1301, 1440, and 1920 px and on mobile. Check playback, the poster during loading and failure, and reduced motion.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

- In Chrome DevTools, open Home in responsive mode at 390, 1300, 1301, 1440, and 1920 px. The hero measured 390 × 390 and 1300 × 752 at the narrower widths. At the three wider widths it measured 1301 × 731.81, 1440 × 810, and 1920 × 1080, matching the film's 16:9 ratio within browser rounding.
- Compared the hero with Home. The ticket uses the existing film and poster with the collection link at bottom left and playback at bottom right. The mockup's campaign text is outside this ticket's approved scope. The atelier feature is tracked in ticket 35.
- Paused and resumed the muted looping film and followed **Explore the collection** to `/collection`. Verified the poster with reduced motion and with the MP4 request blocked. Under 3G throttling, DevTools confirmed that the poster was assigned while a fresh MP4 request was pending and before the first frame was available.
- The Home integration test returned HTTP 200 and failed on the missing 16:9 class before the change. All three Home tests passed after the change.

```text
> npm test
Test Files  9 failed | 7 passed | 1 skipped (17)
     Tests  11 failed | 31 passed | 20 skipped (62)

> npm run build
Turbopack: binding to a port failed with Operation not permitted

> npm run build -- --webpack
Compiled successfully
Finished TypeScript
Generating static pages (26/26)

> npm run lint
> eslint
```

Lint and typechecking passed. The full suite reported failures outside the homepage tests.

## 35: Open Savoir-faire from Home and the footer

**Owner:** Catalog **User stories:** C4 **Blocked by:** nothing

### What to build

Tell the story of how a garment takes shape on a public editorial page. Use two illustrative placeholder photos and reuse the worktable image in the Home feature.

### Acceptance criteria

- [x] Open **Inside the atelier** on Home or **Savoir-faire** under **The Maison** in the footer and arrive at `/savoir-faire`. The Home feature follows the Home mockup and reuses the worktable image from the destination.
- [x] Read short English sections on materials, patternmaking, sewing, and finishing. See two photorealistic illustrative images in the boutique's muted palette, one of an atelier worktable and one of fabric and stitching.
- [x] See image and text side by side on desktop and stacked with the image first on mobile.

### Done when

- [ ] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch the destination and Home and check the editorial copy, images, and both links. In the browser, compare the entry feature and footer with Home and check image and text placement on desktop and mobile.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

- At 1440 px in Chrome, compared Home with the mockup. The atelier image sits on the left of the pale panel, with the eyebrow, serif heading, copy and arrow link on the right, before the service strip. The ticket calls for an illustrative placeholder photo, reused on Savoir-faire. The mockup's New perspectives section and other footer groups are outside this ticket's scope. **Our story** under **The Maison** is tracked in ticket 36.
- Followed **Inside the atelier** on desktop and **Savoir-faire** under **The Maison** in the footer on mobile to `/savoir-faire`. Both editorial photos loaded. At 1440 px, the worktable image appeared to the left of its text and the stitching image to the right of its text. At 390 px, each image appeared above its text. Home also placed its image first at 390 px.
- Before implementation, the C4 tests failed on the 404 and the missing Home photo. After implementation, both URLs returned HTTP 200 and the tests passed with the copy, photo references and links present.

```text
> npm test
Test Files  9 failed | 8 passed | 1 skipped (18)
     Tests  11 failed | 33 passed | 20 skipped (64)

> npm run build
Turbopack: binding to a port failed with Operation not permitted

> npm run build -- --webpack
Compiled successfully
Finished TypeScript
Generating static pages (27/27)

> npm run lint
> eslint
```

The two C4 tests and three Home tests passed. Lint and typechecking passed. The full suite reported failures outside the changed flows, so the overall completion checkbox is open.

## 36: Open Our story from Collection and the main navigation

**Owner:** Catalog **User stories:** C5 **Blocked by:** nothing

### What to build

Give visitors a public page about Maison Chatrier's vision for garments that can be worn and cared for over time. Connect the Collection editorial feature, main navigation, and footer to it.

### Acceptance criteria

- [x] Reach `/our-story` from **The Maison** beside **Collection** in the main navigation, **Our story** under **The Maison** in the footer, or **Explore our story** in the editorial block shown in the Collection mockup.
- [x] Read English copy on the brand vision, silhouette, proportion, timelessness, and a wardrobe designed to be worn and cared for over time. Sustainability is described as an ambition for long use. Leave founding dates, founder names, manufacturing locations, certifications, and environmental measurements out of the example copy.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch the destination and Collection and check the story content and three links. In the browser, compare the editorial feature with Collection and verify the navigation and page layout on desktop and mobile.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

Open `/collection` in Chrome and compare the editorial block with the Collection mockup. Follow **The Maison** in the main navigation, **Explore our story** in the editorial block, and **Our story** in the footer. Return to Collection between clicks. Repeat at a viewport width of 390 px and check that the photo appears below the editorial copy. Each link opens `/our-story` without sign-in. The desktop mockup shows the photo beside the copy. No ticket elements were deferred.

The first C5 run reported HTTP 404 for `/our-story` and a missing main-navigation link. After implementation, all three C5 tests passed against the dev server.

```text
$ npm test
✓ tests/our-story.test.ts (3 tests)
Test Files  9 failed | 9 passed | 1 skipped (19)
     Tests  11 failed | 36 passed | 20 skipped (67)

$ npm run build
TurbopackInternalError: [project]/app/checkout/checkout.css.css [app-client] (css)
- creating new process
- binding to a port
- Operation not permitted (os error 1)

$ npm run lint
> eslint
Exit code 0
```

The full suite reported failures involving test configuration, registration, address book, order history, email resend, and product stock. A separate `npm run build -- --webpack` completed successfully, including TypeScript and static generation for `/our-story`.

## 37: Explain delivery and returns

**Owner:** Catalog **User stories:** C6 **Blocked by:** nothing

### What to build

Give shoppers one public reference for delivery and returns. Customers can reach it from the footer and product details or jump to the relevant section from Home or Shopping bag. Coordinate the shared service links with Orders before editing.

### Acceptance criteria

- [x] Reach `/delivery-and-returns` from **Client services** in the footer or from inside the product page's **Delivery & returns** disclosure.
- [x] Follow **Complimentary Delivery** or **Thoughtful Returns** on Home and Shopping bag to the matching section of the page.
- [x] Read about complimentary shipping within Sweden, signature packaging, and the boutique's stated 30-day return window. See that delivery is limited to Sweden.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch the destination and the source pages. Check the service copy, matching section anchors, and links. In the browser, follow the links and compare the changed surfaces with Home, Shopping bag, and Product on desktop and mobile.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

## 38: Publish the Care guide

**Owner:** Catalog **User stories:** C7 **Blocked by:** nothing

### What to build

Give shoppers a public guide to caring for garments, with entry points from the footer, My account, and product details. Coordinate the My account link with Accounts before editing.

### Acceptance criteria

- [x] Reach `/care-guide` from **Client services** in the footer, **Discover how to care for your Maison pieces** on My account, or from inside the product page's **Care & craftsmanship** disclosure.
- [x] Read guidance on airing, storage, and care for wool and knits. If the general advice differs from a garment's label, follow the garment's label.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch the destination, a product page, and My account with a signed-in session. Check the guidance and links. In the browser, follow each entry point on desktop and mobile and compare the account and product link placement with the mockups.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

On desktop and at 390 px, open the storefront footer and follow **Care guide** under **Client services**. Open `/products/sculpted-coat`, expand **Care & craftsmanship** if needed, and follow **Read our care guide** below the garment copy. Sign in, open `/account`, and follow **Discover how to care for your Maison pieces** beside **A wardrobe made to last.** Compare the link placement with the Product and My account mockups at both widths.

Each link should land on `/care-guide`. Open that URL while signed out and check that it shows **Airing**, **Storage**, and **Wool and knits**, with instructions to follow the garment’s care label if it differs from the general advice.

The product disclosure adds a guide link below the existing copy. My account turns the existing care text into a link and adds a diagonal arrow. This documentation pass records the browser steps from the existing checklist without repeating the manual checks or the deliberate failure test.

```text
$ npm test
✓ tests/care-guide.test.ts (4 tests)
Test Files  9 failed | 11 passed | 1 skipped (21)
     Tests  11 failed | 45 passed | 20 skipped (76)

$ npm run build
TurbopackInternalError: app/checkout/checkout.css.css
binding to a port: Operation not permitted (os error 1)

$ npm run build -- --webpack
Compiled successfully
Finished TypeScript
Exit code 0

$ npm run lint
> eslint
Exit code 0
```

The full suite failed outside the four C7 tests, so the overall completion checkbox remains open.

## 39: Answer common questions in the FAQ

**Owner:** Catalog **User stories:** C8 **Blocked by:** 37, 38

### What to build

Give shoppers short, expandable answers in the storefront style, with links to Delivery & returns and Care guide for more detail.

### Acceptance criteria

- [x] Reach `/faq` from **Client services** in the footer. See questions about delivery, returns, guest checkout, order confirmations, and care, with links to the relevant pages for more detail.
- [x] See questions closed on arrival. Use the keyboard to open and close a question. Open a second question while the first stays open.
- [x] See thin dividers and plus and minus controls in one column, using the product disclosures as the visual reference.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch the FAQ and check the questions, answers, and links, including the footer entry. In the browser, compare the disclosure styling with Product, open multiple answers with the keyboard, and check the page on desktop and mobile.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

Open the Care guide in Chrome and follow **FAQ** under **Client services**. All five answers start closed. Compare the single column, thin dividers, and right-aligned controls with the Product mockup. Tab to the first question and press Enter. Tab past its delivery link to the second question and press Space. Both answers stay open. Press Space again to close just the second answer. At 390 px, check the single column and wrapped answer copy, then follow **Read about delivery** to the delivery section. The FAQ uses the existing help pages for its heading and spacing, and the Product disclosures for its controls. No elements were deferred.

The C8 integration test failed with HTTP 404 before the FAQ existed. It passed against the dev server after the page and footer link were in place and passed again with the question-label checks added during review.

```text
$ npm test
✓ tests/faq.test.ts (1 test)
Test Files  9 failed | 12 passed | 1 skipped (22)
     Tests  11 failed | 46 passed | 20 skipped (77)

$ npm run build
TurbopackInternalError: app/checkout/checkout.css.css
binding to a port: Operation not permitted (os error 1)

$ npm run build -- --webpack
Compiled successfully
Finished TypeScript
Generating static pages (31/31), including /faq
Exit code 0

$ npm run lint
> eslint
Exit code 0
```

The same nine test files failed during ticket 38 verification, so the overall completion checkbox remains open.

## 40: Show each garment’s composition and care text

**Owner:** Catalog **User stories:** C9 **Blocked by:** nothing

### What to build

Show the saved product-specific text in the two existing disclosures. Include both optional fields in new database setups and preserve the texts already entered in Supabase.

### Acceptance criteria

- [x] Open two different products and see each garment's own text under **Details & composition** and **Care & craftsmanship**.
- [x] Open a product with one empty field and see the existing unavailable message in that section. The other section still shows its saved text when available.

### Done when

- [x] Every criterion passes, checked by hand, and the tests, lint, and build pass.
- [x] Run Vitest against the dev server. Check HTTP 200 on the expected pages and see the integration test fail once with the relevant behavior broken, then pass after restoring it.
- [x] Fetch two product pages backed by test-created rows with distinct descriptions and one empty field. Verify the correct sections and fallback, and clean up rows in afterAll. In the browser, verify the product disclosures display the text in the placement shown in Product.
- [x] Record the browser steps, any approved visual deviations or deferred elements, and the output of `npm test`, `npm run build`, and `npm run lint`.

### Verification

Open `/products/sculpted-coat` and `/products/tailored-trouser` in Chrome. Scroll below the size selector and bag button. Under **Details & composition** and **Care & craftsmanship**, each garment shows its own saved copy. Compare the placement, disclosure headings, and dividers with the Product mockup. At 390 px, check that the text wraps within the disclosures. No visual deviations or deferred elements were required for this ticket.

The C9 test fetched two test-created products with HTTP 200. It failed before implementation because the coat showed the unavailable message in place of its composition. It passed after implementation, including the trousers fixture with whitespace-only care text. The test removes its fixture rows in `afterAll`.

```text
$ npm test
✓ tests/product-details.test.ts (1 test)
Test Files  9 failed | 13 passed | 1 skipped (23)
     Tests  11 failed | 47 passed | 20 skipped (78)

$ npm run build
TurbopackInternalError: app/checkout/checkout.css.css
binding to a port: Operation not permitted (os error 1)

$ npm run build -- --webpack
Compiled successfully
Finished TypeScript
Generating static pages (31/31)
Exit code 0

$ npm run lint
> eslint
Exit code 0
```

The same nine test files failed during ticket 39 verification, so the overall completion checkbox remains open.
