-- ============================================================
-- Gali'Pet — Initial database schema
-- Run this in Supabase SQL Editor (or via supabase db push)
-- ============================================================

-- Enable PostGIS for location-based queries
create extension if not exists postgis;

-- ------------------------------------
-- ENUM TYPES
-- ------------------------------------
create type user_role as enum ('owner', 'professional');

create type booking_status as enum (
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled'
);

create type profession_type as enum (
  'veterinarian',
  'trainer',
  'groomer',
  'sitter',
  'walker',
  'insurance'
);

-- ------------------------------------
-- USERS (extends Supabase auth.users)
-- ------------------------------------
create table public.users (
  id          uuid        primary key references auth.users(id) on delete cascade,
  email       text        not null unique,
  role        user_role   not null default 'owner',
  full_name   text        not null,
  avatar_url  text,
  phone       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_updated_at
  before update on public.users
  for each row execute procedure public.handle_updated_at();

-- RLS
alter table public.users enable row level security;

create policy "Users can view their own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.users for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.users for insert
  with check (auth.uid() = id);

-- ------------------------------------
-- PETS
-- ------------------------------------
create table public.pets (
  id             uuid        primary key default gen_random_uuid(),
  owner_id       uuid        not null references public.users(id) on delete cascade,
  name           text        not null,
  species        text        not null,
  breed          text,
  age            numeric(4,1),
  weight         numeric(5,2),
  photo_url      text,
  medical_notes  text,
  created_at     timestamptz not null default now()
);

alter table public.pets enable row level security;

create policy "Owners can CRUD their own pets"
  on public.pets for all
  using (auth.uid() = owner_id);

create policy "Professionals can view pets in their bookings"
  on public.pets for select
  using (
    exists (
      select 1 from public.bookings b
      where b.pet_id = pets.id
        and b.professional_id in (
          select id from public.professionals where user_id = auth.uid()
        )
    )
  );

-- ------------------------------------
-- PROFESSIONALS
-- ------------------------------------
create table public.professionals (
  id               uuid           primary key default gen_random_uuid(),
  user_id          uuid           not null unique references public.users(id) on delete cascade,
  profession_type  profession_type not null,
  bio              text,
  experience_years integer        not null default 0,
  hourly_rate      numeric(8,2)   not null default 0,
  rating           numeric(3,2)   not null default 0,
  rating_count     integer        not null default 0,
  is_verified      boolean        not null default false,
  location         geography(Point, 4326),
  services         text[]         not null default '{}',
  created_at       timestamptz    not null default now()
);

alter table public.professionals enable row level security;

create policy "Anyone can view professionals"
  on public.professionals for select
  using (true);

create policy "Professionals can update their own profile"
  on public.professionals for update
  using (auth.uid() = user_id);

create policy "Professionals can insert their own profile"
  on public.professionals for insert
  with check (auth.uid() = user_id);

-- Spatial index for location queries
create index professionals_location_idx
  on public.professionals using gist(location);

-- ------------------------------------
-- BOOKINGS
-- ------------------------------------
create table public.bookings (
  id               uuid           primary key default gen_random_uuid(),
  owner_id         uuid           not null references public.users(id),
  professional_id  uuid           not null references public.professionals(id),
  pet_id           uuid           not null references public.pets(id),
  service_type     text           not null,
  status           booking_status not null default 'pending',
  scheduled_at     timestamptz    not null,
  duration_minutes integer        not null default 60,
  total_price      numeric(8,2)   not null,
  notes            text,
  created_at       timestamptz    not null default now(),
  updated_at       timestamptz    not null default now()
);

create trigger bookings_updated_at
  before update on public.bookings
  for each row execute procedure public.handle_updated_at();

alter table public.bookings enable row level security;

create policy "Owners can view their bookings"
  on public.bookings for select
  using (auth.uid() = owner_id);

create policy "Professionals can view bookings for them"
  on public.bookings for select
  using (
    exists (
      select 1 from public.professionals p
      where p.id = bookings.professional_id and p.user_id = auth.uid()
    )
  );

create policy "Owners can create bookings"
  on public.bookings for insert
  with check (auth.uid() = owner_id);

create policy "Both parties can update booking status"
  on public.bookings for update
  using (
    auth.uid() = owner_id or
    exists (
      select 1 from public.professionals p
      where p.id = bookings.professional_id and p.user_id = auth.uid()
    )
  );

-- ------------------------------------
-- REVIEWS
-- ------------------------------------
create table public.reviews (
  id           uuid        primary key default gen_random_uuid(),
  booking_id   uuid        not null unique references public.bookings(id) on delete cascade,
  reviewer_id  uuid        not null references public.users(id),
  rating       smallint    not null check (rating between 1 and 5),
  comment      text,
  created_at   timestamptz not null default now()
);

alter table public.reviews enable row level security;

create policy "Anyone can read reviews"
  on public.reviews for select using (true);

create policy "Reviewers can create their own review"
  on public.reviews for insert
  with check (auth.uid() = reviewer_id);

-- Update professional rating on new review
create or replace function public.update_professional_rating()
returns trigger language plpgsql as $$
declare
  prof_id uuid;
begin
  select b.professional_id into prof_id
  from public.bookings b
  where b.id = new.booking_id;

  update public.professionals
  set
    rating = (
      select avg(r.rating)
      from public.reviews r
      join public.bookings b on b.id = r.booking_id
      where b.professional_id = prof_id
    ),
    rating_count = (
      select count(*)
      from public.reviews r
      join public.bookings b on b.id = r.booking_id
      where b.professional_id = prof_id
    )
  where id = prof_id;

  return new;
end;
$$;

create trigger reviews_update_rating
  after insert on public.reviews
  for each row execute procedure public.update_professional_rating();

-- ------------------------------------
-- MESSAGES
-- ------------------------------------
create table public.messages (
  id           uuid        primary key default gen_random_uuid(),
  sender_id    uuid        not null references public.users(id),
  receiver_id  uuid        not null references public.users(id),
  booking_id   uuid        references public.bookings(id),
  content      text        not null,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Users can read their messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send messages"
  on public.messages for insert
  with check (auth.uid() = sender_id);

create policy "Receiver can mark message as read"
  on public.messages for update
  using (auth.uid() = receiver_id);

-- Enable realtime for messages
alter publication supabase_realtime add table public.messages;

-- ------------------------------------
-- NOTIFICATIONS
-- ------------------------------------
create table public.notifications (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references public.users(id) on delete cascade,
  type        text        not null,
  title       text        not null,
  body        text        not null,
  data        jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "Users can read their notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can update their notifications (mark read)"
  on public.notifications for update
  using (auth.uid() = user_id);

-- Enable realtime for notifications
alter publication supabase_realtime add table public.notifications;

-- ------------------------------------
-- STORAGE BUCKETS
-- ------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true),
       ('pet-photos', 'pet-photos', true)
on conflict (id) do nothing;

create policy "Anyone can view avatar images"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Authenticated users can upload avatars"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.role() = 'authenticated');

create policy "Anyone can view pet photos"
  on storage.objects for select
  using (bucket_id = 'pet-photos');

create policy "Authenticated users can upload pet photos"
  on storage.objects for insert
  with check (bucket_id = 'pet-photos' and auth.role() = 'authenticated');

-- ------------------------------------
-- HELPER FUNCTION: Find nearby professionals
-- ------------------------------------
create or replace function public.find_nearby_professionals(
  lat float,
  lng float,
  radius_km float default 20,
  prof_type profession_type default null
)
returns table (
  id               uuid,
  user_id          uuid,
  profession_type  profession_type,
  bio              text,
  experience_years integer,
  hourly_rate      numeric,
  rating           numeric,
  rating_count     integer,
  is_verified      boolean,
  services         text[],
  distance_km      float,
  full_name        text,
  avatar_url       text
) language sql stable as $$
  select
    p.id,
    p.user_id,
    p.profession_type,
    p.bio,
    p.experience_years,
    p.hourly_rate,
    p.rating,
    p.rating_count,
    p.is_verified,
    p.services,
    st_distance(p.location, st_point(lng, lat)::geography) / 1000 as distance_km,
    u.full_name,
    u.avatar_url
  from public.professionals p
  join public.users u on u.id = p.user_id
  where
    p.location is not null
    and st_dwithin(p.location, st_point(lng, lat)::geography, radius_km * 1000)
    and (prof_type is null or p.profession_type = prof_type)
  order by distance_km asc;
$$;
