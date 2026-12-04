# Maison Chatrier

## Local setup

1. Install dependencies with `npm ci`.
2. In your Supabase project, run [db/setup.sql](db/setup.sql) in the SQL Editor.
3. Copy `.env.example` to `.env` and fill in the database connection string and Supabase Auth settings. Use the connection string from the project's **Connect** dialog.
4. In Supabase, open **Authentication → Users → Add user** and create a customer with **Auto Confirm User** selected. Set `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` in `.env` for the login tests in later tickets.
5. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000). Check for the shipping banner, Maison Chatrier wordmark, Collection, Account and Bag links, and the footer. The destinations are built in later tickets.

Keep the dev server running and run `npm test` in a second terminal. Set `TEST_BASE_URL` in `.env` if the server uses a different port. The homepage test checks HTTP 200 and the shared header and footer.

## Stage 2 work order

- **[Orders](docs/tickets/orders.md)** can start tickets 18 (private payment status and shared order contract) and 25 (checkout prefill) in parallel. Once Catalog delivers 19, build Embedded Checkout in 24. Follow with 26 (session recovery and expiry) and 27 (atomic payment webhook).
- **[Catalog](docs/tickets/catalog.md)** owns Algolia and stock. Start 20 (indexing and search), then 21 (filters, sorting, and URL behavior) in parallel with Stripe. Start 19 after the shared order contract in 18 so Orders can use the reservation and stock operations in the same Postgres transaction. Finish 28 after 20 and the post-commit handoff in 27.
- **[Accounts](docs/tickets/accounts.md)** owns Resend. After 18, build 22 (automatic email) and then 23 (Send again) against paid test orders. Use a local test server to verify distinct guest and account recipient addresses and capture sends without delivering real email. These tickets can run before Stripe is connected.

Ticket 29 is owned by Orders and verified together once tickets 21, 22, 23, 25, 26, and 28 are ready. On Vercel, verify that one test-card purchase produces a paid order, one stock deduction, matching Algolia stock, and one confirmation email. Verify that duplicate payment events leave stock and email counts unchanged, and that a Resend failure still allows the Algolia sync. The Vercel Stripe webhook uses a separate signing secret from the local webhook.
