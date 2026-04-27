-- Phase 4: Real-time Chat

create table if not exists public.messages (
  id          uuid        primary key default gen_random_uuid(),
  sender_id   uuid        not null references public.users(id)    on delete cascade,
  receiver_id uuid        not null references public.users(id)    on delete cascade,
  booking_id  uuid        references public.bookings(id) on delete set null,
  content     text        not null check (char_length(content) between 1 and 1000),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists messages_sender_created_idx   on public.messages(sender_id,   created_at desc);
create index if not exists messages_receiver_created_idx on public.messages(receiver_id, created_at desc);
create index if not exists messages_booking_idx          on public.messages(booking_id)  where booking_id is not null;

alter table public.messages enable row level security;

create policy "users_read_own_messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "users_insert_as_sender"
  on public.messages for insert
  with check (auth.uid() = sender_id);

create policy "users_mark_as_read"
  on public.messages for update
  using  (auth.uid() = receiver_id)
  with check (auth.uid() = receiver_id);

-- Enable Realtime for the table
alter publication supabase_realtime add table public.messages;
