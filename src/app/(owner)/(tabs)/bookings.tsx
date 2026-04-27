import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useOwnerBookings } from "@features/booking/hooks/useBooking";
import { Avatar } from "@shared/components/ui/Avatar";
import { ProfessionalCardSkeleton } from "@shared/components/ui/SkeletonCard";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import {
  STATUS_LABELS, STATUS_COLORS, formatMAD, formatScheduled,
  type BookingWithDetails,
} from "@features/booking/types";
import type { BookingStatus } from "@shared/types/database";

const TABS: { key: BookingStatus | "upcoming"; label: string }[] = [
  { key: "upcoming", label: "À venir" },
  { key: "completed", label: "Passées" },
  { key: "cancelled", label: "Annulées" },
];

const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function BookingCard({ booking }: { booking: BookingWithDetails }) {
  const statusColor = STATUS_COLORS[booking.status];
  const proName = booking.professional?.users?.full_name ?? "—";
  const proAvatar = booking.professional?.users?.avatar_url ?? null;
  const petName = booking.pets?.name ?? "—";
  const petSpecies = booking.pets?.species ?? "Autre";

  return (
    <TouchableOpacity
      onPress={() => router.push(`/(owner)/booking/${booking.id}` as any)}
      activeOpacity={0.85}
      style={[styles.card, { borderLeftColor: statusColor }]}
    >
      <View style={styles.cardHeader}>
        <Avatar uri={proAvatar} name={proName} size="sm" />
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>{proName}</Text>
          <Text style={styles.cardService} numberOfLines={1}>
            {PET_EMOJIS[petSpecies] ?? "🐾"} {petName} · {booking.service_type}
          </Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{STATUS_LABELS[booking.status]}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.footerText}>{formatScheduled(booking.scheduled_at)}</Text>
        </View>
        <Text style={styles.price}>{formatMAD(booking.total_price)}</Text>
      </View>
    </TouchableOpacity>
  );
}

function EmptyState({ tab }: { tab: string }) {
  const messages: Record<string, { emoji: string; title: string; desc: string }> = {
    upcoming: {
      emoji: "📅",
      title: "Aucune réservation à venir",
      desc: "Réservez un professionnel depuis l'onglet Recherche.",
    },
    completed: {
      emoji: "✅",
      title: "Aucune réservation passée",
      desc: "Vos réservations terminées apparaîtront ici.",
    },
    cancelled: {
      emoji: "❌",
      title: "Aucune réservation annulée",
      desc: "",
    },
  };
  const m = messages[tab] ?? messages.upcoming;
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>{m.emoji}</Text>
      <Text style={styles.emptyTitle}>{m.title}</Text>
      {m.desc ? <Text style={styles.emptyDesc}>{m.desc}</Text> : null}
      {tab === "upcoming" && (
        <TouchableOpacity
          onPress={() => router.push("/(owner)/(tabs)/search" as any)}
          style={styles.searchCta}
        >
          <Text style={styles.searchCtaText}>Trouver un professionnel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function BookingsScreen() {
  const [activeTab, setActiveTab] = useState<string>("upcoming");
  const [refreshing, setRefreshing] = useState(false);
  const { data: bookings = [], isLoading, refetch } = useOwnerBookings();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const filtered = bookings.filter((b) => {
    if (activeTab === "upcoming")
      return b.status === "pending" || b.status === "confirmed" || b.status === "in_progress";
    return b.status === activeTab;
  });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes réservations</Text>
        <Text style={styles.count}>{bookings.length} total</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {TABS.map((tab) => {
          const count = bookings.filter((b) => {
            if (tab.key === "upcoming")
              return b.status === "pending" || b.status === "confirmed" || b.status === "in_progress";
            return b.status === tab.key;
          }).length;
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {count > 0 && (
                <View style={[styles.tabBadge, active && styles.tabBadgeActive]}>
                  <Text style={[styles.tabBadgeText, active && styles.tabBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          {[0, 1, 2].map((i) => <ProfessionalCardSkeleton key={i} />)}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <BookingCard booking={item} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={<EmptyState tab={activeTab} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row", alignItems: "baseline", justifyContent: "space-between",
    paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, paddingBottom: SIZES.sm,
  },
  title: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  count: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "500" },
  tabRow: {
    flexDirection: "row", paddingHorizontal: SIZES.lg,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 12, gap: 5, borderBottomWidth: 2, borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabLabel: { fontSize: FONT_SIZES.xs, fontWeight: "600", color: COLORS.textMuted },
  tabLabelActive: { color: COLORS.primary },
  tabBadge: {
    minWidth: 18, height: 18, borderRadius: 9, backgroundColor: COLORS.border,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 4,
  },
  tabBadgeActive: { backgroundColor: COLORS.primary },
  tabBadgeText: { fontSize: 10, fontWeight: "700", color: COLORS.textMuted },
  tabBadgeTextActive: { color: "#FFF" },
  list: { padding: SIZES.lg, gap: 0, paddingBottom: SIZES.xxl },
  skeletonList: { padding: SIZES.lg },
  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    marginBottom: 12, borderLeftWidth: 4, borderWidth: 1, borderColor: COLORS.border,
    overflow: "hidden",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
  cardHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: SIZES.md, paddingTop: SIZES.md, paddingBottom: 8,
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  cardService: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
  statusPill: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full,
  },
  statusText: { fontSize: 10, fontWeight: "700", color: "#FFF" },
  cardFooter: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.md, paddingBottom: SIZES.md,
    borderTopWidth: 1, borderTopColor: "#F9FAFB", paddingTop: 8,
  },
  footerItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  footerText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  price: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.primary },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 60, padding: SIZES.xl },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center" },
  emptyDesc: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 },
  searchCta: {
    marginTop: 4, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
  },
  searchCtaText: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: "#FFF" },
});
