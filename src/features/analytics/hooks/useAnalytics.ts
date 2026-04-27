import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import { useProfessionalBookings } from "@features/booking/hooks/useBooking";
import type { BookingWithDetails } from "@features/booking/types";

export type AnalyticsPeriod = "7d" | "30d" | "3m" | "all";

const MONTH_LABELS = ["Jan","Fév","Mar","Avr","Mai","Jui","Jul","Aoû","Sep","Oct","Nov","Déc"];
const DAY_LABELS   = ["Di","Lu","Ma","Me","Je","Ve","Sa"];

function startOf(period: AnalyticsPeriod): Date | null {
  if (period === "all") return null;
  const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
  return new Date(Date.now() - days * 86_400_000);
}

function prevStart(period: AnalyticsPeriod): Date | null {
  if (period === "all") return null;
  const days = period === "7d" ? 14 : period === "30d" ? 60 : 180;
  return new Date(Date.now() - days * 86_400_000);
}

function filterPeriod(bookings: BookingWithDetails[], from: Date | null, to: Date | null = null) {
  return bookings.filter((b) => {
    const t = new Date(b.created_at).getTime();
    if (from && t < from.getTime()) return false;
    if (to   && t >= to.getTime())  return false;
    return true;
  });
}

export interface DashboardStats {
  revenue:        number;
  revenueTrend:   number;
  totalBookings:  number;
  bookingsTrend:  number;
  completionRate: number;
  completed:      number;
  cancelled:      number;
  responseRate:   number;
}

export function useDashboardStats(period: AnalyticsPeriod) {
  const { data: bookings = [], isLoading } = useProfessionalBookings();

  const stats: DashboardStats = useMemo(() => {
    const s0 = startOf(period);
    const sp = prevStart(period);
    const cur = filterPeriod(bookings, s0);
    const prv = s0 && sp ? filterPeriod(bookings, sp, s0) : [];

    const revenue = (bs: BookingWithDetails[]) =>
      bs.filter((b) => b.status === "completed").reduce((s, b) => s + b.total_price, 0);

    const curRev = revenue(cur);
    const prvRev = revenue(prv);
    const revenueTrend = prvRev > 0 ? Math.round(((curRev - prvRev) / prvRev) * 100)
      : curRev > 0 ? 100 : 0;

    const total = cur.length;
    const prevTotal = prv.length;
    const bookingsTrend = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100)
      : total > 0 ? 100 : 0;

    const completed = cur.filter((b) => b.status === "completed").length;
    const cancelled = cur.filter((b) => b.status === "cancelled").length;
    const completionRate = completed + cancelled > 0
      ? Math.round((completed / (completed + cancelled)) * 100) : 0;

    const responded = cur.filter((b) => b.status !== "pending").length;
    const responseRate = total > 0 ? Math.round((responded / total) * 100) : 0;

    return { revenue: curRev, revenueTrend, totalBookings: total, bookingsTrend,
             completionRate, completed, cancelled, responseRate };
  }, [bookings, period]);

  return { stats, isLoading };
}

export interface ChartBar { label: string; value: number; }

export function useRevenueChart(period: AnalyticsPeriod): ChartBar[] {
  const { data: bookings = [] } = useProfessionalBookings();

  return useMemo(() => {
    const completed = bookings.filter((b) => b.status === "completed");

    if (period === "7d") {
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.now() - (6 - i) * 86_400_000);
        const key = d.toISOString().split("T")[0];
        const value = completed
          .filter((b) => b.scheduled_at.split("T")[0] === key)
          .reduce((s, b) => s + b.total_price, 0);
        return { label: DAY_LABELS[d.getDay()], value: Math.round(value) };
      });
    }

    if (period === "30d") {
      return Array.from({ length: 4 }, (_, i) => {
        const end   = new Date(Date.now() - i * 7 * 86_400_000);
        const start = new Date(end.getTime() - 7 * 86_400_000);
        const value = completed
          .filter((b) => { const t = new Date(b.scheduled_at); return t >= start && t < end; })
          .reduce((s, b) => s + b.total_price, 0);
        return { label: `S${4 - i}`, value: Math.round(value) };
      }).reverse();
    }

    if (period === "3m") {
      return Array.from({ length: 3 }, (_, i) => {
        const now  = new Date();
        const mOff = 2 - i;
        const start = new Date(now.getFullYear(), now.getMonth() - mOff, 1);
        const end   = new Date(now.getFullYear(), now.getMonth() - mOff + 1, 1);
        const value = completed
          .filter((b) => { const t = new Date(b.scheduled_at); return t >= start && t < end; })
          .reduce((s, b) => s + b.total_price, 0);
        return { label: MONTH_LABELS[start.getMonth()], value: Math.round(value) };
      });
    }

    // all — group by month
    if (!completed.length) return [];
    const map = new Map<string, number>();
    for (const b of completed) {
      const d = new Date(b.scheduled_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, (map.get(key) ?? 0) + b.total_price);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => ({ label: MONTH_LABELS[parseInt(k.split("-")[1]) - 1], value: Math.round(v) }));
  }, [bookings, period]);
}

export interface ActivityItem {
  id:   string;
  type: "new_booking" | "confirmed" | "completed" | "cancelled" | "payment";
  desc: string;
  date: string;
}

export function useRecentActivity(): ActivityItem[] {
  const { data: bookings = [] } = useProfessionalBookings();

  return useMemo(() => {
    const items: ActivityItem[] = [];
    for (const b of bookings) {
      const ownerName = b.users?.full_name ?? "Client";
      if (b.status === "pending") {
        items.push({ id: `nb-${b.id}`, type: "new_booking",
          desc: `Nouvelle réservation de ${ownerName}`, date: b.created_at });
      } else if (b.status === "confirmed") {
        items.push({ id: `cf-${b.id}`, type: "confirmed",
          desc: `${ownerName} — réservation confirmée`, date: b.updated_at });
      } else if (b.status === "completed") {
        items.push({ id: `cp-${b.id}`, type: "completed",
          desc: `Prestation terminée avec ${ownerName}`, date: b.updated_at });
        items.push({ id: `py-${b.id}`, type: "payment",
          desc: `Paiement reçu — ${b.total_price.toFixed(0)} MAD`, date: b.updated_at });
      } else if (b.status === "cancelled") {
        items.push({ id: `ca-${b.id}`, type: "cancelled",
          desc: `Annulation par ${ownerName}`, date: b.updated_at });
      }
    }
    return items
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
  }, [bookings]);
}

export interface ServiceBreakdown { service: string; count: number; percentage: number; }

export function useServicesBreakdown(): ServiceBreakdown[] {
  const { data: bookings = [] } = useProfessionalBookings();
  return useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) map.set(b.service_type, (map.get(b.service_type) ?? 0) + 1);
    const total = bookings.length || 1;
    return Array.from(map.entries())
      .sort(([, a], [, b]) => b - a)
      .map(([service, count]) => ({ service, count, percentage: Math.round((count / total) * 100) }));
  }, [bookings]);
}

// Professional's own reviews (reviews join through bookings — no direct professional_id on reviews)
export function useProReviews(professionalId: string | null) {
  return useQuery<Array<{ id: string; rating: number; comment: string | null; created_at: string }>>({
    queryKey: ["pro-reviews", professionalId],
    queryFn: async () => {
      if (!supabase || !professionalId) return [];

      // Get all booking IDs for this professional first
      const { data: proBookings, error: bookingErr } = await (supabase as any)
        .from("bookings")
        .select("id")
        .eq("professional_id", professionalId);

      if (bookingErr) {
        console.error("useProReviews bookings error:", bookingErr.message);
        return [];
      }

      const bookingIds = (proBookings ?? []).map((b: any) => b.id) as string[];
      if (!bookingIds.length) return [];

      const { data, error } = await (supabase as any)
        .from("reviews")
        .select("id, rating, comment, created_at")
        .in("booking_id", bookingIds)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) {
        console.error("useProReviews reviews error:", error.message);
        return [];
      }
      return data ?? [];
    },
    enabled: !!professionalId,
  });
}
