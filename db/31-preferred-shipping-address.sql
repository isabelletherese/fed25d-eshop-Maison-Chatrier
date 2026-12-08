begin;

alter table public.shipping_addresses
  add column if not exists is_preferred boolean not null default false
  constraint shipping_addresses_preferred_swedish_check check (not is_preferred or country_code = 'SE');

create unique index if not exists shipping_addresses_one_preferred_per_user
  on public.shipping_addresses (user_id) where is_preferred;

commit;
