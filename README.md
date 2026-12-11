# Maison Chatrier

[Visit the storefront on Vercel](https://maison-chatrier.vercel.app/)

An e-commerce storefront for Maison Chatrier, a fashion boutique with a focus on precise tailoring and pieces designed to be worn over time. Shoppers can explore the collection, manage their account, and check out as a guest or with an account.

## Built by

- [Elena Holmberg](https://github.com/elenaholmberg)
- [Isabelle Reynolds](https://github.com/isabelletherese)
- [Erik Grahn](https://github.com/erik-grahn)

## Project areas

| Area                                 | Owner    | Integration                                                                                                                                                           |
| ------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Products](docs/tickets/catalog.md)  | Erik     | **Algolia** powers collection search, filters, and sorting. Product availability is synced after payment.                                                             |
| [Accounts](docs/tickets/accounts.md) | Elena    | **Resend** delivers order confirmation emails and lets signed-in shoppers request another copy from My orders.                                                        |
| [Orders](docs/tickets/orders.md)     | Isabelle | **Stripe Embedded Checkout** handles payments in test mode. A successful payment updates the order and stock, then triggers the Algolia sync and Resend confirmation. |

## Tech stack

![Next.js](https://img.shields.io/badge/Next.js-222222?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-222222?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-222222?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-222222?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-222222?style=flat-square&logo=postgresql&logoColor=white)
![Algolia](https://img.shields.io/badge/Algolia-222222?style=flat-square&logo=algolia&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-222222?style=flat-square&logo=resend&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-222222?style=flat-square&logo=stripe&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-222222?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-222222?style=flat-square&logo=vercel&logoColor=white)

## Run locally

1. Install dependencies with `npm ci`.
2. Run [`db/setup.sql`](db/setup.sql) in the Supabase SQL Editor.
3. Copy [`.env.example`](.env.example) to `.env` and fill in the values for your database, Supabase Auth, and integrations.
4. Run `npm run index:products` to populate Algolia, then run `npm run dev` and open [localhost:3000](http://localhost:3000).

Run `npm test` with the dev server running.
