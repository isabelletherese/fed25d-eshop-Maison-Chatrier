alter table public.orders
  alter column user_id drop not null,
  add column if not exists contact_email text,
  add column if not exists guest_token_hash text,
  add column if not exists is_gift boolean not null default false,
  add column if not exists gift_note text;
