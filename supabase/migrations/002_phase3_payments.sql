-- Phase 3: add Stripe payment tracking to bookings
alter table public.bookings
  add column if not exists payment_intent_id text,
  add column if not exists paid_at timestamptz;

-- Index for quick payment lookup
create index if not exists bookings_payment_intent_idx
  on public.bookings (payment_intent_id)
  where payment_intent_id is not null;

-- Allow professionals to see bookings for their calendar (date range queries)
create index if not exists bookings_scheduled_at_idx
  on public.bookings (professional_id, scheduled_at);
