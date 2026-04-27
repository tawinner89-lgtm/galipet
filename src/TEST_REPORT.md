# Gali'Pet — End-to-End Verification Report
Date: 2026-04-25

---

## 1. TypeScript
✅ **0 errors** — `npx tsc --noEmit` passes cleanly before and after fixes.

---

## 2. Required Files
All required files exist and are non-empty:

| File | Status |
|------|--------|
| `src/app/(auth)/_layout.tsx` | ✅ |
| `src/app/(auth)/welcome.tsx` | ✅ |
| `src/app/(auth)/login.tsx` | ✅ |
| `src/app/(auth)/register.tsx` | ✅ |
| `src/app/(auth)/onboarding-owner.tsx` | ✅ |
| `src/app/(auth)/onboarding-professional.tsx` | ✅ |
| `src/app/(owner)/_layout.tsx` | ✅ |
| `src/app/(owner)/(tabs)/_layout.tsx` | ✅ |
| `src/app/(owner)/(tabs)/index.tsx` (Home) | ✅ |
| `src/app/(owner)/(tabs)/search.tsx` | ✅ |
| `src/app/(owner)/(tabs)/bookings.tsx` | ✅ |
| `src/app/(owner)/(tabs)/messages.tsx` | ✅ |
| `src/app/(owner)/(tabs)/profile.tsx` | ✅ |
| `src/app/(owner)/professional/[id].tsx` | ✅ |
| `src/app/(owner)/booking/create.tsx` | ✅ |
| `src/app/(owner)/booking/[id].tsx` | ✅ |
| `src/app/(owner)/booking/review.tsx` | ✅ |
| `src/app/(owner)/chat/[userId].tsx` | ✅ |
| `src/app/(owner)/pet/[id].tsx` | ✅ |
| `src/app/(professional)/_layout.tsx` | ✅ |
| `src/app/(professional)/(tabs)/_layout.tsx` | ✅ |
| `src/app/(professional)/(tabs)/index.tsx` (Dashboard) | ✅ |
| `src/app/(professional)/(tabs)/requests.tsx` | ✅ |
| `src/app/(professional)/(tabs)/calendar.tsx` | ✅ |
| `src/app/(professional)/(tabs)/messages.tsx` | ✅ |
| `src/app/(professional)/(tabs)/profile.tsx` | ✅ |
| `src/app/(professional)/chat/[userId].tsx` | ✅ |
| `src/app/_layout.tsx` | ✅ |
| `src/core/lib/supabase.ts` | ✅ |
| `src/core/providers/AuthProvider.tsx` | ✅ |
| `src/core/providers/QueryProvider.tsx` | ✅ |
| `src/features/auth/hooks/useAuth.ts` | ✅ |
| `src/features/booking/hooks/useBooking.ts` | ✅ |
| `src/features/chat/hooks/useChat.ts` | ✅ |
| `src/features/search/hooks/useSearch.ts` | ✅ |
| `src/features/payments/hooks/usePayment.ts` | ✅ |
| `src/features/notifications/hooks/useNotifications.ts` | ✅ |

---

## 3. Import Issues
✅ **No broken imports.** All named exports and file paths verified:
- `useAnalytics.ts` exports `useDashboardStats`, `useRevenueChart`, `useRecentActivity`, `useServicesBreakdown`, `AnalyticsPeriod`, `ChartBar`, `ActivityItem` — all consumed correctly in `(professional)/index.tsx`.
- `booking/types.ts` exports `BookingWithDetails`, `STATUS_LABELS`, `STATUS_COLORS`, `formatMAD`, `formatScheduled`, `DURATION_OPTIONS`, `calcPrice`, `BookingDraft`, `INITIAL_DRAFT` — all consumed correctly across booking screens.
- `search/types.ts` exports `PROFESSION_LABELS`, `PROFESSION_EMOJIS`, `PROFESSION_COLORS`, `NearbyProfessional`, `ProfessionalDetail` — all consumed correctly.
- `global.css` at `src/global.css` is correctly imported from `src/app/_layout.tsx` as `../global.css`.

---

## 4. Database Schema
All `supabase.from("table_name")` calls verified against migrations:

| Table | Columns used | Status |
|-------|-------------|--------|
| `users` | `id, email, role, full_name, avatar_url, phone` | ✅ |
| `pets` | `id, owner_id, name, species, breed, age, weight, photo_url, medical_notes` | ✅ |
| `professionals` | `id, user_id, profession_type, bio, experience_years, hourly_rate, rating, rating_count, is_verified, services` | ✅ |
| `bookings` | `id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes` | ✅ |
| `reviews` | `id, booking_id, reviewer_id, rating, comment` | ✅ |
| `messages` | `id, sender_id, receiver_id, booking_id, content, read_at` | ✅ |

**FK join hints verified:**
- `professionals!bookings_professional_id_fkey` ✅
- `users!professionals_user_id_fkey` ✅
- `pets!bookings_pet_id_fkey` ✅
- `users!bookings_owner_id_fkey` ✅
- `users!messages_sender_id_fkey` ✅
- `users!messages_receiver_id_fkey` ✅
- `users!reviewer_id` ✅

**Issues found and fixed:**
- ❌→✅ `useProfessionalDetail` reviews query filtered on `bookings.professional_id` without joining `bookings` in select — reviews were always empty. **Fixed:** rewrote as two-step query (fetch booking IDs first, then `.in("booking_id", bookingIds)`).

---

## 5. Navigation Flow

**Root navigator (`_layout.tsx`):**
✅ Unauthenticated → `/(auth)/welcome`
✅ Owner → `/(owner)/(tabs)` (skipped during onboarding)
✅ Professional → `/(professional)/(tabs)` (skipped during onboarding)
✅ Guards against re-redirecting when already in the correct segment

**All `router.push/replace` calls verified:**
- Auth screens link correctly to each other (`/(auth)/login` ↔ `/(auth)/register`)
- Onboarding screens redirect to correct tabs on completion
- `/(owner)/booking/${id}` — dynamic booking detail ✅
- `/(owner)/booking/review?bookingId=...` — review screen ✅
- `/(owner)/booking/create` with params ✅
- `/(owner)/chat/[userId]` with params ✅
- `/(owner)/professional/${id}` ✅
- `/(owner)/pet/add` → resolves to `pet/[id].tsx` with `id="add"` (supported — `isNew = id === "add"` guard is in place) ✅

---

## 6. Tab Navigation
✅ No stray `tabs.tsx` at group root level
✅ Owner `(tabs)/_layout.tsx` screen names: `index`, `search`, `bookings`, `messages`, `profile` — match files exactly
✅ Professional `(tabs)/_layout.tsx` screen names: `index`, `requests`, `calendar`, `messages`, `profile` — match files exactly
✅ Both `(tabs)` groups registered as `name="(tabs)"` in their parent Stack layouts

---

## 7. Runtime Safety

**Supabase guards:**
✅ Every Supabase call uses `(supabase as any).from()` — no unguarded `.from()` calls found
✅ `supabase` null-guards present in all hooks: `if (!supabase || !user?.id) return []`
✅ `AuthProvider` guards with `if (!supabase) { setInitialized(true); return; }`

**react-native-maps:**
✅ Wrapped in `try/catch` with graceful fallback UI ("Carte indisponible en Expo Go")

**@stripe/stripe-react-native:**
✅ `useStripe` loaded via `try { require(...) } catch` with null fallback
✅ `StripeProvider` loaded via `try { require(...) } catch` with null fallback
✅ `usePayment` shows user-friendly alert if Stripe unavailable

**expo-notifications:**
✅ Entire module loaded via `try { require(...) } catch` in `_layout.tsx`

---

## 8. Bugs Found & Fixed

| # | File | Bug | Fix |
|---|------|-----|-----|
| 1 | `src/features/search/hooks/useSearch.ts:141-148` | `useProfessionalDetail` reviews query filtered on `bookings.professional_id` without joining `bookings` → reviews always empty | Rewrote as two-step: fetch booking IDs first, then `.in("booking_id", ids)` |
| 2 | `src/shared/types/database.ts:52-53` | `ProfessionalRow` declared nonexistent `latitude`/`longitude` columns (schema has `location geography`) | Replaced with `location?: unknown` |
| 3 | `supabase/migrations/001_initial_schema.sql` (RPC) | `find_nearby_professionals` RPC didn't return `latitude`/`longitude` → `ProfessionalsMap` filtered them out, showing zero map markers | Added migration `005_fix_nearby_rpc_lat_lng.sql` with `st_y(location::geometry)` / `st_x(location::geometry)`; updated Database type |

---

## Summary

**PASS** — TypeScript clean, all files present, all imports resolve, navigation correct, DB schema aligned. 3 bugs found and fixed (silent reviews query, wrong type fields, missing lat/lng from map RPC).

> To apply the map fix: run `supabase db push` or execute `supabase/migrations/005_fix_nearby_rpc_lat_lng.sql` in the Supabase SQL Editor.
