-- Fix: expose latitude & longitude from the geography point so the map can place markers.
-- Previously the RPC only returned distance_km; without lat/lng the map rendered no pins.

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
  avatar_url       text,
  latitude         float,
  longitude        float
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
    u.avatar_url,
    st_y(p.location::geometry) as latitude,
    st_x(p.location::geometry) as longitude
  from public.professionals p
  join public.users u on u.id = p.user_id
  where
    p.location is not null
    and st_dwithin(p.location, st_point(lng, lat)::geography, radius_km * 1000)
    and (prof_type is null or p.profession_type = prof_type)
  order by distance_km asc;
$$;
