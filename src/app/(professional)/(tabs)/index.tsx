import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import { useProfessionalBookings } from "@features/booking/hooks/useBooking";
import {
  useDashboardStats,
  useRevenueChart,
  useRecentActivity,
  useServicesBreakdown,
  type AnalyticsPeriod,
  type ChartBar,
  type ActivityItem,
} from "@features/analytics/hooks/useAnalytics";
import { Avatar } from "@shared/components/ui/Avatar";
import { RatingStars } from "@shared/components/ui/RatingStars";
import { Badge } from "@shared/components/ui/Badge";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import { relativeTime } from "@shared/utils/relativeTime";
import type { ProfessionalRow } from "@shared/types/database";
import type { BookingWithDetails } from "@features/booking/types";

// ── Period chips ──────────────────────────────────────────────────────────────
const PERIODS: { key: AnalyticsPeriod; label: string }[] = [
  { key: "7d",  label: "7 jours" },
  { key: "30d", label: "30 jours" },
  { key: "3m",  label: "3 mois" },
  { key: "all", label: "Tout" },
];

function PeriodSelector({
  value, onChange,
}: { value: AnalyticsPeriod; onChange: (p: AnalyticsPeriod) => void }) {
  return (
    <View style={ps.row}>
      {PERIODS.map((p) => (
        <TouchableOpacity
          key={p.key}
          onPress={() => onChange(p.key)}
          style={[ps.chip, value === p.key && ps.chipActive]}
          activeOpacity={0.7}
        >
          <Text style={[ps.label, value === p.key && ps.labelActive]}>{p.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const ps = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, paddingHorizontal: SIZES.lg, paddingVertical: SIZES.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  label: { fontSize: FONT_SIZES.xs, fontWeight: "600", color: COLORS.textSecondary },
  labelActive: { color: "#FFF" },
});

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, trend, icon, bg,
}: {
  label: string; value: string; sub?: string; trend?: number; icon: string; bg: string;
}) {
  const hasTrend = trend !== undefined && trend !== 0;
  const up = (trend ?? 0) >= 0;
  return (
    <View style={[sc.card, { backgroundColor: bg }]}>
      <View style={sc.row}>
        <Text style={sc.icon}>{icon}</Text>
        {hasTrend && (
          <View style={[sc.trendBadge, up ? sc.trendUp : sc.trendDown]}>
            <Ionicons name={up ? "trending-up" : "trending-down"} size={10} color={up ? COLORS.success : COLORS.error} />
            <Text style={[sc.trendText, up ? { color: COLORS.success } : { color: COLORS.error }]}>
              {Math.abs(trend!)}%
            </Text>
          </View>
        )}
      </View>
      <Text style={sc.value}>{value}</Text>
      {sub && <Text style={sc.sub}>{sub}</Text>}
      <Text style={sc.label}>{label}</Text>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: RADIUS.xl,
    padding: SIZES.md,
    gap: 4,
    minWidth: "47%",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  icon: { fontSize: 22 },
  trendBadge: {
    flexDirection: "row", alignItems: "center", gap: 2,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.full,
  },
  trendUp:   { backgroundColor: "#DCFCE7" },
  trendDown: { backgroundColor: "#FEE2E2" },
  trendText: { fontSize: 9, fontWeight: "700" },
  value:  { fontSize: FONT_SIZES["2xl"], fontWeight: "900", color: COLORS.textPrimary },
  sub:    { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  label:  { fontSize: FONT_SIZES.xs, fontWeight: "600", color: COLORS.textSecondary },
});

// ── Bar chart ─────────────────────────────────────────────────────────────────
const CHART_H = 120;

function BarChart({ data, onSelect }: { data: ChartBar[]; onSelect?: (b: ChartBar | null) => void }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const [selected, setSelected] = useState<number | null>(null);

  const handlePress = (i: number) => {
    const next = selected === i ? null : i;
    setSelected(next);
    onSelect?.(next !== null ? data[next] : null);
  };

  return (
    <View style={ch.container}>
      {data.map((bar, i) => {
        const pct = bar.value / max;
        const barH = Math.max(pct * CHART_H, bar.value > 0 ? 4 : 2);
        const active = selected === i;
        return (
          <TouchableOpacity
            key={`${bar.label}-${i}`}
            onPress={() => handlePress(i)}
            style={ch.barGroup}
            activeOpacity={0.75}
          >
            <Text style={ch.amount}>
              {bar.value > 0 ? (bar.value >= 1000 ? `${(bar.value / 1000).toFixed(1)}k` : bar.value) : ""}
            </Text>
            <View style={[ch.track, { height: CHART_H }]}>
              <View
                style={[
                  ch.bar,
                  { height: barH },
                  active && ch.barActive,
                  bar.value === 0 && ch.barEmpty,
                ]}
              />
            </View>
            <Text style={[ch.label, active && ch.labelActive]}>{bar.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const ch = StyleSheet.create({
  container: { flexDirection: "row", alignItems: "flex-end", gap: 6, paddingHorizontal: 4 },
  barGroup: { flex: 1, alignItems: "center", gap: 4 },
  amount: { fontSize: 9, color: COLORS.textMuted, fontWeight: "600", height: 14 },
  track: { width: "100%", justifyContent: "flex-end", alignItems: "center" },
  bar: { width: "100%", backgroundColor: COLORS.primary, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barActive: { backgroundColor: COLORS.accent },
  barEmpty: { backgroundColor: "#E5E7EB", height: 2 },
  label: { fontSize: 9, color: COLORS.textMuted, fontWeight: "600", textAlign: "center" },
  labelActive: { color: COLORS.primary, fontWeight: "800" },
});

// ── Activity feed ─────────────────────────────────────────────────────────────
const ACTIVITY_ICONS: Record<ActivityItem["type"], string> = {
  new_booking: "📅",
  confirmed:   "✔️",
  completed:   "✅",
  cancelled:   "❌",
  payment:     "💰",
};

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (!items.length) {
    return (
      <View style={af.empty}>
        <Text style={af.emptyText}>Aucune activité récente.</Text>
      </View>
    );
  }
  return (
    <View>
      {items.map((item, i) => (
        <View key={item.id} style={af.item}>
          <View style={af.leftCol}>
            <View style={af.iconCircle}>
              <Text style={af.iconEmoji}>{ACTIVITY_ICONS[item.type]}</Text>
            </View>
            {i < items.length - 1 && <View style={af.line} />}
          </View>
          <View style={af.content}>
            <Text style={af.desc}>{item.desc}</Text>
            <Text style={af.time}>{relativeTime(item.date)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const af = StyleSheet.create({
  item:       { flexDirection: "row", gap: 12, minHeight: 48 },
  leftCol:    { alignItems: "center", width: 32 },
  iconCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center", justifyContent: "center",
  },
  iconEmoji: { fontSize: 14 },
  line:       { flex: 1, width: 1, backgroundColor: COLORS.border, marginTop: 4, marginBottom: 4 },
  content:    { flex: 1, justifyContent: "center", paddingBottom: 16, gap: 2 },
  desc:       { fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, fontWeight: "500" },
  time:       { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  empty:      { paddingVertical: 16, alignItems: "center" },
  emptyText:  { fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
});

// ── Service breakdown ─────────────────────────────────────────────────────────
function ServiceBreakdown({ services }: { services: Array<{ service: string; count: number; percentage: number }> }) {
  if (!services.length) {
    return <Text style={{ color: COLORS.textMuted, fontSize: FONT_SIZES.sm }}>Aucun service enregistré.</Text>;
  }
  return (
    <View style={sb.container}>
      {services.slice(0, 6).map((s) => (
        <View key={s.service} style={sb.row}>
          <Text style={sb.name} numberOfLines={1}>{s.service}</Text>
          <View style={sb.track}>
            <View style={[sb.fill, { width: `${s.percentage}%` }]} />
          </View>
          <Text style={sb.count}>{s.count}</Text>
        </View>
      ))}
    </View>
  );
}

const sb = StyleSheet.create({
  container: { gap: 10 },
  row:       { flexDirection: "row", alignItems: "center", gap: 10 },
  name:      { width: 110, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: "500" },
  track:     { flex: 1, height: 8, backgroundColor: "#F3F4F6", borderRadius: 4, overflow: "hidden" },
  fill:      { height: "100%", backgroundColor: COLORS.primary, borderRadius: 4 },
  count:     { width: 24, textAlign: "right", fontSize: FONT_SIZES.xs, fontWeight: "700", color: COLORS.textPrimary },
});

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sec.container}>
      <Text style={sec.title}>{title}</Text>
      <View style={sec.card}>{children}</View>
    </View>
  );
}

const sec = StyleSheet.create({
  container: { paddingHorizontal: SIZES.lg, marginBottom: SIZES.md },
  title: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary, marginBottom: 10 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SIZES.md,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
});

// ── Upcoming booking row ──────────────────────────────────────────────────────
function UpcomingRow({ booking }: { booking: BookingWithDetails }) {
  const name  = booking.users?.full_name ?? "Client";
  const date  = new Date(booking.scheduled_at).toLocaleDateString("fr-FR", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
  return (
    <TouchableOpacity
      style={ur.row}
      activeOpacity={0.7}
      onPress={() => router.push("/(professional)/(tabs)/requests" as any)}
    >
      <View style={ur.dot} />
      <View style={ur.info}>
        <Text style={ur.name}>{name} · {booking.service_type}</Text>
        <Text style={ur.date}>{date}</Text>
      </View>
      <Text style={[ur.price, { color: COLORS.primary }]}>{booking.total_price} MAD</Text>
    </TouchableOpacity>
  );
}

const ur = StyleSheet.create({
  row:   { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  dot:   { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  info:  { flex: 1, gap: 2 },
  name:  { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textPrimary },
  date:  { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  price: { fontSize: FONT_SIZES.sm, fontWeight: "700" },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ProfessionalDashboard() {
  const { profile, user } = useAuthStore();
  const [period, setPeriod] = useState<AnalyticsPeriod>("30d");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBar, setSelectedBar] = useState<ChartBar | null>(null);

  const { data: professional, refetch: refetchPro } = useQuery<ProfessionalRow | null>({
    queryKey: ["pro-profile", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return null;
      const { data, error } = await (supabase as any)
        .from("professionals").select("*").eq("user_id", user.id).single();
      if (error) return null;
      return data as ProfessionalRow;
    },
    enabled: !!user?.id,
  });

  const { data: allBookings = [], refetch: refetchBookings } = useProfessionalBookings();
  const { stats, isLoading } = useDashboardStats(period);
  const chartData    = useRevenueChart(period);
  const activities   = useRecentActivity();
  const services     = useServicesBreakdown();

  const upcoming = allBookings
    .filter((b) => (b.status === "confirmed" || b.status === "in_progress") && new Date(b.scheduled_at) > new Date())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
    .slice(0, 3);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchPro(), refetchBookings()]);
    setRefreshing(false);
  }, [refetchPro, refetchBookings]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Bonjour, {firstName} 👋</Text>
            <Text style={styles.subGreeting}>Tableau de bord analytique</Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/(professional)/(tabs)/profile" as any)}>
            <View style={styles.avatarWrap}>
              <Avatar uri={profile?.avatar_url} name={profile?.full_name} size="md" />
              {professional?.is_verified && (
                <View style={styles.verifiedDot}>
                  <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Rating / rate strip */}
        {professional && (
          <View style={styles.strip}>
            <RatingStars rating={professional.rating} size={13} showCount count={professional.rating_count} />
            <Text style={styles.stripRate}>{professional.hourly_rate} MAD/h</Text>
            {professional.is_verified
              ? <Badge label="Vérifié ✓" variant="success" dot />
              : <Badge label="En attente" variant="warning" dot />
            }
          </View>
        )}

        {/* Period selector */}
        <PeriodSelector value={period} onChange={setPeriod} />

        {/* Stats 2×2 grid */}
        <View style={styles.statsWrap}>
          <View style={styles.statsRow}>
            <StatCard
              icon="💰" label="Revenus" sub="MAD"
              value={stats.revenue.toFixed(0)}
              trend={stats.revenueTrend}
              bg="#F0EFFE"
            />
            <StatCard
              icon="📋" label="Réservations"
              value={String(stats.totalBookings)}
              trend={stats.bookingsTrend}
              bg="#ECFDF5"
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="✅" label="Taux de complétion"
              value={`${stats.completionRate}%`}
              sub={`${stats.completed} terminées · ${stats.cancelled} annulées`}
              bg="#FFF7ED"
            />
            <StatCard
              icon="⚡" label="Taux de réponse"
              value={`${stats.responseRate}%`}
              bg="#EFF6FF"
            />
          </View>
        </View>

        {/* Revenue chart */}
        <Section title="📈 Revenus">
          {selectedBar && (
            <Text style={styles.selectedBarText}>
              {selectedBar.label} — {selectedBar.value} MAD
            </Text>
          )}
          {chartData.length > 0 ? (
            <BarChart data={chartData} onSelect={setSelectedBar} />
          ) : (
            <Text style={styles.emptyChart}>Pas encore de données.</Text>
          )}
        </Section>

        {/* Upcoming bookings */}
        {upcoming.length > 0 && (
          <Section title="📅 Prochaines réservations">
            {upcoming.map((b) => <UpcomingRow key={b.id} booking={b} />)}
            <TouchableOpacity
              onPress={() => router.push("/(professional)/(tabs)/requests" as any)}
              style={styles.seeAll}
            >
              <Text style={styles.seeAllText}>Voir toutes les demandes</Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          </Section>
        )}

        {/* Activity feed */}
        <Section title="⚡ Activité récente">
          <ActivityFeed items={activities} />
        </Section>

        {/* Services breakdown */}
        {services.length > 0 && (
          <Section title="🛠 Services les plus demandés">
            <ServiceBreakdown services={services} />
          </Section>
        )}

        {/* Quick actions */}
        <View style={[styles.quickWrap, { paddingBottom: SIZES.xl }]}>
          <Text style={styles.quickTitle}>Actions rapides</Text>
          <View style={styles.quickRow}>
            {[
              { icon: "clipboard-outline", label: "Demandes",
                sub: stats.totalBookings > 0 ? `${allBookings.filter(b=>b.status==="pending").length} en attente` : "Aucune",
                highlight: allBookings.filter(b=>b.status==="pending").length > 0,
                path: "/(professional)/(tabs)/requests" },
              { icon: "calendar-outline", label: "Agenda", sub: "Disponibilités", highlight: false,
                path: "/(professional)/(tabs)/calendar" },
              { icon: "chatbubbles-outline", label: "Messages", sub: "Conversations", highlight: false,
                path: "/(professional)/(tabs)/messages" },
              { icon: "person-outline", label: "Profil", sub: "Modifier", highlight: false,
                path: "/(professional)/(tabs)/profile" },
            ].map((a) => (
              <TouchableOpacity
                key={a.label}
                onPress={() => router.push(a.path as any)}
                style={[styles.quickCard, a.highlight && styles.quickCardHL]}
                activeOpacity={0.8}
              >
                <Ionicons name={a.icon as any} size={22} color={a.highlight ? COLORS.warning : COLORS.primary} />
                <Text style={styles.quickLabel}>{a.label}</Text>
                <Text style={styles.quickSub}>{a.sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  header:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center",
                  paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, paddingBottom: SIZES.sm,
                  backgroundColor: COLORS.surface },
  greeting:     { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  subGreeting:  { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  avatarWrap:   { position: "relative" },
  verifiedDot:  { position: "absolute", bottom: -2, right: -2, backgroundColor: COLORS.surface, borderRadius: 8 },
  strip: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: COLORS.surface, paddingHorizontal: SIZES.lg,
    paddingBottom: SIZES.sm, paddingTop: 4,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  stripRate: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.primary },
  statsWrap: { padding: SIZES.lg, gap: 12 },
  statsRow:  { flexDirection: "row", gap: 12 },
  selectedBarText: {
    textAlign: "center", fontSize: FONT_SIZES.sm, fontWeight: "700",
    color: COLORS.accent, marginBottom: 8,
  },
  emptyChart: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, textAlign: "center", paddingVertical: 8 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 12 },
  seeAllText: { fontSize: FONT_SIZES.sm, color: COLORS.primary, fontWeight: "600" },
  quickWrap: { paddingHorizontal: SIZES.lg },
  quickTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary, marginBottom: 10 },
  quickRow:  { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  quickCard: {
    width: "47%", backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    padding: SIZES.md, gap: 6, borderWidth: 1, borderColor: COLORS.border,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6 },
      android: { elevation: 1 },
    }),
  },
  quickCardHL: { borderColor: COLORS.warning, backgroundColor: "#FFFBF0" },
  quickLabel:  { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  quickSub:    { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});
