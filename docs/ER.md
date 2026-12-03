# ER diagram

```mermaid
erDiagram
    AUTH_USERS o|--o{ ORDERS : places
    AUTH_USERS ||--o| SHOPPER_PROFILES : has
    AUTH_USERS ||--o{ SHIPPING_ADDRESSES : saves
    PRODUCTS ||--|{ PRODUCT_SIZES : offers
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCT_SIZES ||--o{ ORDER_ITEMS : identifies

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
        timestamptz created_at
    }

    PRODUCTS {
        uuid id PK
        text slug UK
        text name
        text category
        text color
        text fit_description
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
```

- `AUTH_USERS` shows the referenced fields of Supabase Auth's managed `auth.users` table.
- Product category is outerwear, tops, or trousers. Each product has at least one photo.
- Collection position is unique and determines the default display order.
- Product ID and size are unique together. Size is XS, S, M, or L, and stock is zero or greater.
- Prices are stored as integer öre and are zero or greater. Order item quantity is greater than zero.
- The order ID serves as the order number. Order totals use saved line quantities, unit prices, and any saved discount.
- Status is calculated from the order's placement time when My orders or My account is loaded.
- A guest order has no `user_id`. My account selects only orders with the signed-in user's ID.
- Each shopper has at most one profile. A saved profile requires a nonblank full name and allows a null phone number.
- My account and Personal details use the saved profile when it exists and the latest own order's name and phone otherwise. A null phone in a saved profile stays empty.
- My account shows the latest own order's shipping address. Orders store the recipient details at checkout. Profile changes leave these order snapshots intact.
- Supabase Auth manages the current email and pending email change. The profile stores no email address.
- Each saved shipping address belongs to one user. Only that user can view, update, or delete it.
- A saved address requires a country or territory code and nonblank recipient name, street address, and city. Region and phone can be null. Swedish addresses require a five-digit postcode. Other addresses can store their local postcode format or a null postcode.
- Saved addresses sort by creation time newest first. Editing an address preserves its creation time. Existing order delivery snapshots are independent of saved addresses.
- Removing a user cascades to their profile, saved shipping addresses, and orders. Removing an order cascades to its items.
- Removing a product cascades to its sizes. A size referenced by an order item cannot be deleted.
- App tables have row-level security enabled with no browser policies. The shopping bag is stored in the browser.
