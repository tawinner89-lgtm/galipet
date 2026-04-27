import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useProfessionalBookings, useUpdateBookingStatus } from "@features/booking/hooks/useBooking";
import { Avatar } from "@shared/components/ui/Avatar";
import { Button } from "@shared/components/ui/Button";
import { ProfessionalCardSkeleton } from "@shared/components/ui/SkeletonCard";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import { STATUS_LABELS, STATUS_COLORS, formatMAD, formatScheduled, type BookingWithDetails } from "@features/booking/types";
import type { BookingStatus } from "@shared/types/database";

const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function PendingCard({
  booking,
  onAccept,
  onRefuse,
  isLoading,
}: {
  booking: BookingWithDetails;
  onAccept: () => void;
  onRefuse: () => void;
  isLoading: boolean;
}) {
  const ownerName = booking.users?.full_name ?? "—";
  const ownerAvatar = booking.users?.avatar_url ?? null;
  const petName = booking.pets?.name ?? "—";
  const petSpecies = booking.pets?.species ?? "Autre";

  return (
    <View style={styles.pendingCard}>
      {/* Owner row */}
      <View style={styles.cardHeader}>
        <Avatar uri={ownerAvatar} name={ownerName} size="sm" />
        <View style={styles.headerInfo}>
          <Text style={styles.ownerName}>{ownerName}</Text>
          <Text style={styles.ownerSub}>
            {PET_EMOJIS[petSpecies] ?? "🐾"} {petName} · {booking.service_type}
          </Text>
        </View>
        <Text style={styles.price}>{formatMAD(booking.total_price)}</Text>
      </View>

      {/* Date/time */}
      <View style={styles.dateRow}>
        <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.dateText}>{formatScheduled(booking.scheduled_at)}</Text>
      </View>

      {/* Duration */}
      <View style={styles.dateRow}>
        <Ionicons name="hourglass-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.dateText}>{booking.duration_minutes} minutes</Text>
      </View>

      {/* Notes */}
      {booking.notes && (
        <View style={styles.noteBox}>
          <Text style={styles.noteText} numberOfLines={2}>{booking.notes}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          title="Refuser"
          onPress={onRefuse}
          variant="danger"
          size="sm"
          style={{ flex: 1 }}
          disabled={isLoading}
        />
        <Button
          title="Accepter"
          onPress={onAccept}
          size="sm"
          style={{ flex: 1 }}
          loading={isLoading}
        />
      </View>
    </View>
  );
}

function HistoryCard({ booking }: { booking: BookingWithDetails }) {
  const statusColor = STATUS_COLORS[booking.status];
  const ownerName = booking.users?.full_name ?? "—";
  const ownerAvatar = booking.users?.avatar_url ?? null;
  const petName = booking.pets?.name ?? "—";
  const petSpecies = booking.pets?.species ?? "Autre";

  return (
    <View style={[styles.historyCard, { borderLeftColor: statusColor }]}>
      <View style={styles.cardHeader}>
        <Avatar uri={ownerAvatar} name={ownerName} size="sm" />
        <View style={styles.headerInfo}>
          <Text style={styles.ownerName}>{ownerName}</Text>
          <Text style={styles.ownerSub}>
            {PET_EMOJIS[petSpecies] ?? "🐾"} {petName} · {booking.service_type}
          </Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{STATUS_LABELS[booking.status]}</Text>
        </View>
      </View>
      <View style={styles.dateRow}>
        <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
        <Text style={styles.dateText}>{formatScheduled(booking.scheduled_at)}</Text>
        <Text style={styles.price}>{formatMAD(booking.total_price)}</Text>
      </View>
    </View>
  );
}

type ActiveTab = "pending" | "upcoming" | "history";

export default function RequestsScreen() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("pending");
  const [refreshing, setRefreshing] = useState(false);
  const { data: bookings = [], isLoading, refetch } = useProfessionalBookings();
  const updateStatus = useUpdateBookingStatus();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const pending = bookings.filter((b) => b.status === "pending");
  const upcoming = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "in_progress"
  );
  const history = bookings.filter(
    (b) => b.status === "completed" || b.status === "cancelled"
  );

  const handleAccept = (booking: BookingWithDetails) => {
    updateStatus.mutate({ id: booking.id, status: "confirmed" });
  };

  const handleRefuse = (booking: BookingWithDetails) => {
    Alert.alert("Refuser la demande", "Cette action est irréversible.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Refuser",
        style: "destructive",
        onPress: () => updateStatus.mutate({ id: booking.id, status: "cancelled" }),
      },
    ]);
  };

  const handleStartService = (booking: BookingWithDetails) => {
    updateStatus.mutate({ id: booking.id, status: "in_progress" });
  };

  const handleCompleteService = (booking: BookingWithDetails) => {
    Alert.alert("Terminer la prestation", "Confirmer la fin de la prestation ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Terminer",
        onPress: () => updateStatus.mutate({ id: booking.id, status: "completed" }),
      },
    ]);
  };

  const TABS: { key: ActiveTab; label: string; count: number }[] = [
    { key: "pending", label: "Demandes", count: pending.length },
    { key: "upcoming", label: "À venir", count: upcoming.length },
    { key: "history", label: "Historique", count: history.length },
  ];

  const currentData =
    activeTab === "pending" ? pending : activeTab === "upcoming" ? upcoming : history;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Réservations</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
            {tab.count > 0 && (
              <View style={[styles.tabBadge, activeTab === tab.key && styles.tabBadgeActive]}>
                <Text style={[styles.tabBadgeText, activeTab === tab.key && styles.tabBadgeTextActive]}>
                  {tab.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.skeletonList}>
          {[0, 1].map((i) => <ProfessionalCardSkeleton key={i} />)}
        </View>
      ) : (
        <FlatList
          data={currentData}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => {
            if (activeTab === "pending") {
              return (
                <PendingCard
                  booking={item}
                  onAccept={() => handleAccept(item)}
                  onRefuse={() => handleRefuse(item)}
                  isLoading={updateStatus.isPending}
                />
              );
            }
            if (activeTab === "upcoming") {
              return (
                <View>
                  <HistoryCard booking={item} />
                  <View style={styles.upcomingActions}>
                    {item.status === "confirmed" && (
                      <Button
                        title="Démarrer la prestation"
                        onPress={() => handleStartService(item)}
                        size="sm"
                        fullWidth
                        loading={updateStatus.isPending}
                      />
                    )}
                    {item.status === "in_progress" && (
                      <Button
                        title="Terminer la prestation"
                        onPress={() => handleCompleteService(item)}
                        size="sm"
                        fullWidth
                        loading={updateStatus.isPending}
                        style={{ backgroundColor: COLORS.success }}
                      />
                    )}
                  </View>
                </View>
              );
            }
            return <HistoryCard booking={item} />;
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>
                {activeTab === "pending" ? "📋" : activeTab === "upcoming" ? "📅" : "📚"}
              </Text>
              <Text style={styles.emptyTitle}>
                {activeTab === "pending"
                  ? "Aucune demande en attente"
                  : activeTab === "upcoming"
                  ? "Aucune réservation à venir"
                  : "Aucun historique"}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, paddingBottom: SIZES.sm,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  title: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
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
  list: { padding: SIZES.md, gap: 0, paddingBottom: SIZES.xxl },
  skeletonList: { padding: SIZES.lg },
  pendingCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.border, overflow: "hidden",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
  historyCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, marginBottom: 8,
    borderLeftWidth: 3, borderWidth: 1, borderColor: COLORS.border, overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: SIZES.md, paddingBottom: 8,
  },
  headerInfo: { flex: 1 },
  ownerName: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  ownerSub: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 1 },
  price: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.primary },
  dateRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: SIZES.md, paddingBottom: 8,
  },
  dateText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, flex: 1 },
  noteBox: {
    marginHorizontal: SIZES.md, marginBottom: 8, backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.sm, padding: 8,
  },
  noteText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, lineHeight: 16 },
  actions: {
    flexDirection: "row", gap: 8, padding: SIZES.md,
    borderTopWidth: 1, borderTopColor: "#F3F4F6",
  },
  upcomingActions: { paddingHorizontal: SIZES.md, paddingBottom: SIZES.sm, marginTop: -4 },
  statusPill: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full,
  },
  statusText: { fontSize: 10, fontWeight: "700", color: "#FFF" },
  empty: { alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 60 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center" },
});
