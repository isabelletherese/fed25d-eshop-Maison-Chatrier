alter table public.orders
  add column if not exists preferred_address_save_status text
  check (preferred_address_save_status in ('pending', 'saved', 'failed'));
