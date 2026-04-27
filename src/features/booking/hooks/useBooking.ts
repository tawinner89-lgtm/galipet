import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import type { BookingStatus } from "@shared/types/database";
import type { BookingWithDetails } from "../types";

// Used by owner — includes professional info for display
const OWNER_BOOKING_SELECT = `
  id, owner_id, professional_id, pet_id,
  service_type, status, scheduled_at, duration_minutes,
  total_price, notes, created_at, updated_at,
  professionals!bookings_professional_id_fkey(
    id, user_id, profession_type, hourly_rate,
    users!professionals_user_id_fkey(full_name, avatar_url)
  ),
  pets!bookings_pet_id_fkey(id, name, species, photo_url),
  users!bookings_owner_id_fkey(full_name, avatar_url)
`;

// Used by professional — no back-join to professionals (already known), includes owner info
const PRO_BOOKING_SELECT = `
  id, owner_id, professional_id, pet_id,
  service_type, status, scheduled_at, duration_minutes,
  total_price, notes, created_at, updated_at,
  users!bookings_owner_id_fkey(full_name, avatar_url),
  pets!bookings_pet_id_fkey(id, name, species, photo_url)
`;

// ── Owner: all bookings ───────────────────────────────────────────────────────
export function useOwnerBookings() {
  const { user } = useAuthStore();
  return useQuery<BookingWithDetails[]>({
    queryKey: ["owner-bookings", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return [];
      const { data, error } = await (supabase as any)
        .from("bookings")
        .select(OWNER_BOOKING_SELECT)
        .eq("owner_id", user.id)
        .order("scheduled_at", { ascending: false });
      if (error) {
        console.error("useOwnerBookings error:", error.message);
        throw new Error(error.message);
      }
      return (data ?? []) as BookingWithDetails[];
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60,
  });
}

// ── Professional: all bookings ────────────────────────────────────────────────
export function useProfessionalBookings() {
  const { user } = useAuthStore();
  return useQuery<BookingWithDetails[]>({
    queryKey: ["pro-bookings", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return [];

      // Step 1 — resolve professional.id from auth user
      const { data: proData, error: proError } = await (supabase as any)
        .from("professionals")
        .select("id")
        .eq("user_id", user.id)
        .single();

      console.log("[useProfessionalBookings] proData:", proData, "proError:", proError?.message);

      if (!proData) return [];

      // Step 2 — fetch bookings for this professional
      const { data, error } = await (supabase as any)
        .from("bookings")
        .select(PRO_BOOKING_SELECT)
        .eq("professional_id", proData.id)
        .order("scheduled_at", { ascending: false });

      console.log("[useProfessionalBookings] bookings count:", data?.length, "error:", error?.message);

      if (error) throw new Error(error.message);
      return (data ?? []) as BookingWithDetails[];
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60,
  });
}

// ── Single booking detail ─────────────────────────────────────────────────────
export function useBookingDetail(bookingId: string | null) {
  return useQuery<BookingWithDetails | null>({
    queryKey: ["booking-detail", bookingId],
    queryFn: async () => {
      if (!supabase || !bookingId) return null;
      const { data, error } = await (supabase as any)
        .from("bookings")
        .select(OWNER_BOOKING_SELECT)
        .eq("id", bookingId)
        .single();
      if (error) throw new Error(error.message);
      return data as BookingWithDetails;
    },
    enabled: !!bookingId,
  });
}

// ── Create booking ────────────────────────────────────────────────────────────
export function useCreateBooking() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      professional_id: string;
      pet_id: string;
      service_type: string;
      scheduled_at: string;
      duration_minutes: number;
      total_price: number;
      notes?: string;
    }) => {
      if (!supabase || !user?.id) throw new Error("Non authentifié");
      const { data, error } = await (supabase as any)
        .from("bookings")
        .insert({ ...payload, owner_id: user.id, status: "pending" })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-bookings"] });
      qc.invalidateQueries({ queryKey: ["pro-bookings"] });
    },
  });
}

// ── Update booking status ─────────────────────────────────────────────────────
export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: BookingStatus }) => {
      if (!supabase) throw new Error("Client Supabase non initialisé");
      const { error } = await (supabase as any)
        .from("bookings")
        .update({ status })
        .eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ["owner-bookings"] });
      qc.invalidateQueries({ queryKey: ["pro-bookings"] });
      qc.invalidateQueries({ queryKey: ["booking-detail", id] });
      qc.invalidateQueries({ queryKey: ["pro-stats"] });
    },
  });
}
