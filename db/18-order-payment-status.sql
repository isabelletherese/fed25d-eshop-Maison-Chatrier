alter table public.orders
  add column if not exists payment_status text check (payment_status in ('pending', 'paid', 'cancelled'));
