alter table public.orders
  add column if not exists stripe_checkout_session_id text unique;
