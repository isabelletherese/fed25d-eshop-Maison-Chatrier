## 02: Introduce the boutique

**Owner:** Catalog   **User stories:** C1   **Blocked by:** 01

### What to build

Give visitors a Maison Chatrier homepage with a clear path to the collection. Verify the link destination in this ticket and check the live collection once 03 lands.

### Acceptance criteria

- [x] Open the homepage and follow its collection link to the shop.

### Done when

- [ ] Every criterion passes, checked by hand, and the tests and the build pass.
- [x] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [x] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

### Verification

Run `npm run dev`, open `http://localhost:3000/` in Chrome, and click
**Explore the collection**. The click reached `/collection`, which returned
404 as expected until ticket 03 adds the collection page.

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

**Owner:** Catalog   **User stories:** C2   **Blocked by:** 01

### What to build

Let shoppers browse the launch garments and combine category, name search, and price sorting on the collection page.

### Acceptance criteria

- [ ] Open the collection with no controls selected and see six garments in curated order across outerwear, tops, and trousers.
- [ ] Select a category and search for part of a garment name in mixed case. Only garments matching both controls appear.
- [ ] Sort matching garments by price low to high or high to low and see the corresponding order.
- [ ] Search for a name that does not match. An empty state appears and the search term and category selection remain visible.

### Done when

- [ ] Every criterion passes, checked by hand, and the tests and the build pass.
- [ ] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [ ] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.

## 07: Choose a size and add it to the bag

**Owner:** Catalog   **User stories:** C3   **Blocked by:** 06

### What to build

Show garment photos, fit, price, and size availability. Pass the chosen available product-size ID and quantity to the shopping bag.

### Acceptance criteria

- [ ] Open a garment and see photos, a fit description, one color, a price in SEK, and sizes XS–L.
- [ ] Open the launch garment with a sold-out size and verify that size is marked sold out and cannot be added.
- [ ] Select an available size and add it to the bag.

### Done when

- [ ] Every criterion passes, checked by hand, and the tests and the build pass.
- [ ] Run the Vitest integration test against the dev server and observe it fail when the covered behavior is temporarily broken. Restore the behavior and verify the test passes.
- [ ] Record the output of `npm test`, `npm run build`, and `npm run lint`, and explain how to verify the ticket in the browser.
