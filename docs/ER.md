# ER diagram

```mermaid
erDiagram
    AUTH_USERS o|--o{ ORDERS : places
    AUTH_USERS ||--o| SHOPPER_PROFILES : has
    AUTH_USERS ||--o{ SHIPPING_ADDRESSES : saves
    PRODUCTS ||--|{ PRODUCT_SIZES : offers
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCT_SIZES ||--o{ ORDER_ITEMS : identifies
    ORDERS ||--o{ ORDER_EMAIL_ATTEMPTS : records

    AUTH_USERS {
        uuid id PK
        text email
    }

    SHOPPER_PROFILES {
        uuid user_id PK, FK
        text full_name
        text phone_number
    }

    SHIPPING_ADDRESSES {
        uuid id PK
        uuid user_id FK
        text full_name
        text street_address
        text country_code
        text region
        text postcode
        text city
        text phone_number
        boolean is_preferred
        timestamptz created_at
    }

    PRODUCTS {
        uuid id PK
        text slug UK
        text name
        text category
        text color
        text fit_description
        text details_composition
        text care_craftsmanship
        text[] photo_paths
        integer price_ore
        integer collection_position
    }

    PRODUCT_SIZES {
        uuid id PK
        uuid product_id FK
        text size
        integer stock
    }

    ORDERS {
        uuid id PK
        uuid user_id FK
        timestamptz placed_at
        text payment_status
        text preferred_address_save_status
        text stripe_checkout_session_id UK
        timestamptz last_email_sent_at
        text full_name
        text street_address
        text postcode
        text city
        text phone_number
        text contact_email
        text guest_token_hash
        boolean is_gift
        text gift_note
        text promo_code
        integer discount_ore
    }

    ORDER_ITEMS {
        uuid order_id PK, FK
        uuid product_size_id PK, FK
        text product_name
        text size
        integer unit_price_ore
        integer quantity
    }

    ORDER_EMAIL_ATTEMPTS {
        uuid id PK
        uuid order_id FK
        text kind
        text idempotency_key UK
        timestamptz started_at
        timestamptz claim_expires_at
        text outcome
        jsonb message_payload
    }
```

- `AUTH_USERS` shows the referenced fields of Supabase Auth's managed `auth.users` table.
- Product category is outerwear, tops, or trousers. Each product has at least one photo.
- `products.details_composition` and `products.care_craftsmanship` are optional text fields. Use the existing unavailable message for a missing or blank value in either field. New database setups include both columns. Existing Supabase values are preserved.
- Collection position is unique and determines the default display order.
- Product ID and size are unique together. Size is XS, S, M, or L, and stock is zero or greater.
- Prices are stored as integer öre and are zero or greater. Order item quantity is greater than zero.
- The order ID serves as the order number. Order totals use saved line quantities, unit prices, and any saved discount.
- Stage 2 payment status is `pending`, `paid`, or `cancelled`. A Stripe Checkout Session belongs to at most one order. Session ID can be null before Stripe confirms session creation. The order ID identifies the session creation attempt for idempotent retry.
- The order items on a pending order reserve their own quantities. Purchasable quantity is stock less the quantities on active pending orders. The stock check and reservation are made in one transaction.
- A confirmed payment transitions a pending order to paid and deducts its reserved quantities in one transaction. Expiry or a definite session creation failure cancels a pending order and releases the reservation without deducting stock. An uncertain setup result keeps the reservation active.
- Payment status is persisted. A null payment status identifies a Stage 1 demo order, which keeps its simulated fulfillment labels. Only paid orders qualify for confirmation email. Ticket 18 adds the payment status column. Ticket 24 adds the Stripe session column.
- A guest order has no `user_id` and uses the order-specific cookie checked against `guest_token_hash`. My account and My orders select only orders with the signed-in user's ID.
- The order stores the contact email and purchase snapshot at checkout. For signed-in shoppers the email comes from their account. For guests it comes from checkout, and using it for automatic email awaits teacher clarification.
- An email attempt belongs to a paid order. Its kind is automatic or resend, and its outcome tracks an in-progress claim, accepted send, confirmed failure, or uncertain result.
- At most one email attempt holds an active claim per order. An uncertain attempt can be reclaimed with its existing key and immutable message payload within Resend's idempotency window.
- `last_email_sent_at` is null until Resend confirms acceptance. A new customer-triggered resend requires at least one minute since the last successful send. Each new attempt has a unique key.
- Each shopper has at most one profile. A saved profile requires a nonblank full name and allows a null phone number.
- My account and Personal details use the saved profile when it exists and the latest own order's name and phone otherwise. A null phone in a saved profile stays empty.
- My account shows the latest own order's shipping address. Orders store the recipient details at checkout. Profile changes leave these order snapshots intact.
- Supabase Auth manages the current email and pending email change. The profile stores no email address.
- Each saved shipping address belongs to one user. Only that user can view, update, or delete it.
- A saved address requires a country or territory code and nonblank recipient name, street address, and city. Region and phone can be null. Swedish addresses require a five-digit postcode. Other addresses can store their local postcode format or a null postcode.
- Stage 2 adds `shipping_addresses.is_preferred` with a default of false. Only Swedish addresses can be preferred.
- A partial unique index on user ID allows at most one preferred address per shopper. Switching the preference clears the previous choice and sets the new one in a single transaction.
- `orders.preferred_address_save_status` defaults to null for orders without a request, including existing orders and guest orders. A signed-in shopper's checked selection is stored as `pending`. On the first paid transition, the status becomes `saved` or `failed`. Unpaid and cancelled orders never apply the request.
- Match only the order owner's Swedish saved addresses using the submitted recipient name, street, city, postcode, and phone. Trim the submitted text, compare Swedish postcodes as five digits without a space, and treat an empty phone as null. Reuse a matching entry without altering its saved details. A new entry uses the order's shipping snapshot, Sweden, and a null region.
- A failed preferred-address update rolls back the address changes and records `failed` while preserving the paid transition. The order keeps its own shipping snapshot, and a repeated payment event leaves the address save outcome and preference intact.
- The only saved Swedish address is treated as preferred. Adding a second Swedish address preserves the first as the stored preference. With two or more saved Swedish addresses, clearing the checkbox or deleting the preferred address can leave the shopper without a stored preference.
- Saved addresses sort by creation time newest first. Editing an address preserves its creation time. Existing order delivery snapshots are independent of saved addresses.
- Removing a user cascades to their profile, saved shipping addresses, and orders. Removing an order cascades to its items and email attempts.
- Removing a product cascades to its sizes. A size referenced by an order item cannot be deleted.
- App tables have row-level security enabled with no browser policies. The shopping bag is stored in the browser.
