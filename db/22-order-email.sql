begin;

alter table public.orders
  add column if not exists last_email_sent_at timestamptz;

create table if not exists public.order_email_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  kind text not null check (kind in ('automatic', 'resend')),
  idempotency_key text not null unique,
  started_at timestamptz not null default now(),
  claim_expires_at timestamptz not null,
  outcome text not null check (outcome in ('in_progress', 'accepted', 'failed', 'uncertain')),
  message_payload jsonb not null
);

create unique index if not exists order_email_one_automatic_attempt
  on public.order_email_attempts (order_id) where kind = 'automatic';

alter table public.order_email_attempts enable row level security;

commit;
