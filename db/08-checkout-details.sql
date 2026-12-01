alter table public.orders
  add column if not exists phone_number text,
  add column if not exists promo_code text,
  add column if not exists discount_ore integer not null default 0 check (discount_ore >= 0);
