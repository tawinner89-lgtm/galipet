import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import type { NearbyProfessional, SearchFilters, ProfessionalDetail } from "../types";
import type { ProfessionType } from "@shared/types/database";

// ── Nearby professionals via PostGIS RPC ──────────────────────────────────────
export function useNearbyProfessionals(
  lat: number | null,
  lng: number | null,
  radius = 20,
  filters: SearchFilters = {}
) {
  return useQuery<NearbyProfessional[]>({
    queryKey: ["nearby-professionals", lat, lng, radius, filters],
    queryFn: async () => {
      if (lat === null || lng === null) return [];

      const { data, error } = await (supabase as any).rpc("find_nearby_professionals", {
        lat,
        lng,
        radius_km: radius,
        prof_type: filters.profession_type ?? null,
      });
      if (error) throw new Error(error.message);

      let results = (data as NearbyProfessional[]) ?? [];

      if (filters.min_rating !== undefined) {
        results = results.filter((p) => p.rating >= filters.min_rating!);
      }
      if (filters.max_price !== undefined) {
        results = results.filter((p) => p.hourly_rate <= filters.max_price!);
      }
      if (filters.services?.length) {
        results = results.filter((p) =>
          filters.services!.some((s) => p.services.includes(s))
        );
      }

      return results;
    },
    enabled: lat !== null && lng !== null,
    staleTime: 1000 * 60 * 3,
  });
}

// ── Text search (name / profession) ──────────────────────────────────────────
export function useSearchProfessionals(
  query: string,
  filters: SearchFilters = {}
) {
  return useQuery<NearbyProfessional[]>({
    queryKey: ["search-professionals", query, filters],
    queryFn: async () => {
      if (!query.trim()) return [];

      // Join users + professionals
      let req = (supabase as any)
        .from("professionals")
        .select(
          `id, user_id, profession_type, bio, experience_years,
           hourly_rate, rating, rating_count, is_verified, services,
           users!inner(full_name, avatar_url)`
        );

      if (filters.profession_type) {
        req = req.eq("profession_type", filters.profession_type as ProfessionType);
      }
      if (filters.min_rating !== undefined) {
        req = req.gte("rating", filters.min_rating);
      }
      if (filters.max_price !== undefined) {
        req = req.lte("hourly_rate", filters.max_price);
      }

      const { data, error } = await req;
      if (error) throw new Error(error.message);

      const lq = query.toLowerCase();
      const rows = (data ?? []) as Array<{
        id: string;
        user_id: string;
        profession_type: ProfessionType;
        bio: string | null;
        experience_years: number;
        hourly_rate: number;
        rating: number;
        rating_count: number;
        is_verified: boolean;
        services: string[];
        users: { full_name: string; avatar_url: string | null };
      }>;

      return rows
        .filter(
          (p) =>
            p.users.full_name.toLowerCase().includes(lq) ||
            p.profession_type.toLowerCase().includes(lq) ||
            p.bio?.toLowerCase().includes(lq)
        )
        .map((p) => ({
          id: p.id,
          user_id: p.user_id,
          profession_type: p.profession_type,
          bio: p.bio,
          experience_years: p.experience_years,
          hourly_rate: p.hourly_rate,
          rating: p.rating,
          rating_count: p.rating_count,
          is_verified: p.is_verified,
          services: p.services,
          distance_km: 0,
          full_name: p.users.full_name,
          avatar_url: p.users.avatar_url,
        }));
    },
    enabled: query.trim().length > 1,
    staleTime: 1000 * 60 * 2,
  });
}

// ── Professional detail ───────────────────────────────────────────────────────
export function useProfessionalDetail(professionalId: string | null) {
  return useQuery<ProfessionalDetail | null>({
    queryKey: ["professional-detail", professionalId],
    queryFn: async () => {
      if (!professionalId) return null;

      const [{ data: prof, error: profErr }, { data: proBookings }] =
        await Promise.all([
          (supabase as any)
            .from("professionals")
            .select(
              `id, user_id, profession_type, bio, experience_years,
               hourly_rate, rating, rating_count, is_verified, services,
               users!inner(full_name, avatar_url)`
            )
            .eq("id", professionalId)
            .single(),
          (supabase as any)
            .from("bookings")
            .select("id")
            .eq("professional_id", professionalId),
        ]);

      const bookingIds = (proBookings ?? []).map((b: any) => b.id) as string[];

      let reviews: any[] = [];
      let revErr: any = null;
      if (bookingIds.length > 0) {
        const { data: revData, error: revError } = await (supabase as any)
          .from("reviews")
          .select(
            `id, rating, comment, created_at,
             users!reviewer_id(full_name, avatar_url)`
          )
          .in("booking_id", bookingIds)
          .order("created_at", { ascending: false })
          .limit(10);
        reviews = revData ?? [];
        revErr = revError;
      }

      if (profErr) throw new Error(profErr.message);

      const p = prof as {
        id: string;
        user_id: string;
        profession_type: ProfessionType;
        bio: string | null;
        experience_years: number;
        hourly_rate: number;
        rating: number;
        rating_count: number;
        is_verified: boolean;
        services: string[];
        users: { full_name: string; avatar_url: string | null };
      };

      return {
        id: p.id,
        user_id: p.user_id,
        profession_type: p.profession_type,
        bio: p.bio,
        experience_years: p.experience_years,
        hourly_rate: p.hourly_rate,
        rating: p.rating,
        rating_count: p.rating_count,
        is_verified: p.is_verified,
        services: p.services,
        distance_km: 0,
        full_name: p.users.full_name,
        avatar_url: p.users.avatar_url,
        reviews: revErr ? [] : (reviews ?? []).map((r: any) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          created_at: r.created_at,
          reviewer: {
            full_name: r.users?.full_name ?? "Anonyme",
            avatar_url: r.users?.avatar_url ?? null,
          },
        })),
      };
    },
    enabled: !!professionalId,
  });
}
