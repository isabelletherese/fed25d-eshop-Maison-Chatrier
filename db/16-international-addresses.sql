begin;

alter table public.shipping_addresses
  add column if not exists country_code text not null default 'SE' check (country_code ~ '^[A-Z]{2}$'),
  add column if not exists region text,
  alter column postcode drop not null,
  drop constraint if exists shipping_addresses_postcode_check,
  drop constraint if exists shipping_addresses_swedish_postcode_check;

alter table public.shipping_addresses
  add constraint shipping_addresses_swedish_postcode_check
    check (country_code <> 'SE' or (postcode is not null and postcode ~ '^[0-9]{5}$'));

commit;
