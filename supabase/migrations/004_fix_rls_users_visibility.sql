-- ============================================================
-- Fix: allow booking parties to see each other's basic user info
-- Without this, professionals can't see owner names/avatars in
-- their bookings (users RLS only allowed auth.uid() = id).
-- ============================================================

-- Professionals can view the basic profile of owners who booked them
create policy "Professionals can view owners in their bookings"
  on public.users for select
  using (
    exists (
      select 1
      from public.bookings b
      join public.professionals p on p.id = b.professional_id
      where b.owner_id = users.id
        and p.user_id = auth.uid()
    )
  );

-- Owners can view the basic profile of professionals they booked
create policy "Owners can view professionals in their bookings"
  on public.users for select
  using (
    exists (
      select 1
      from public.bookings b
      join public.professionals p on p.id = b.professional_id
      where p.user_id = users.id
        and b.owner_id = auth.uid()
    )
  );
