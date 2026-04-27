import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useBookingDetail, useUpdateBookingStatus } from "@features/booking/hooks/useBooking";
import { Avatar } from "@shared/components/ui/Avatar";
import { Badge } from "@shared/components/ui/Badge";
import { Button } from "@shared/components/ui/Button";
import { Card } from "@shared/components/ui/Card";
import { LoadingScreen } from "@shared/components/ui/LoadingScreen";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import {
  STATUS_LABELS, STATUS_COLORS, formatMAD, formatScheduled,
  DURATION_OPTIONS,
} from "@features/booking/types";
import { PROFESSION_LABELS, PROFESSION_EMOJIS } from "@features/search/types";
import type { BookingStatus } from "@shared/types/database";

const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function CountdownBadge({ scheduledAt }: { scheduledAt: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    const update = () => {
      const diff = new Date(scheduledAt).getTime() - Date.now();
      if (diff <= 0) { setLabel("Maintenant"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      if (h > 24) setLabel(`Dans ${Math.floor(h / 24)} jours`);
      else if (h > 0) setLabel(`Dans ${h}h${m.toString().padStart(2, "0")}`);
      else setLabel(`Dans ${m} min`);
    };
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [scheduledAt]);

  return (
    <View style={cd.pill}>
      <Ionicons name="time-outline" size={13} color={COLORS.primary} />
      <Text style={cd.text}>{label}</Text>
    </View>
  );
}

const cd = StyleSheet.create({
  pill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 5, alignSelf: "flex-start",
  },
  text: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: COLORS.primary },
});

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: booking, isLoading, isError } = useBookingDetail(id ?? null);
  const updateStatus = useUpdateBookingStatus();

  if (isLoading) return <LoadingScreen />;
  if (isError || !booking) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.errorBox}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={styles.errorTitle}>Réservation introuvable</Text>
          <Button title="Retour" onPress={() => router.back()} variant="outline" size="sm" />
        </View>
      </SafeAreaView>
    );
  }

  const statusColor = STATUS_COLORS[booking.status];
  const proName = booking.professional?.users?.full_name ?? "—";
  const proAvatar = booking.professional?.users?.avatar_url ?? null;
  const profType = booking.professional?.profession_type;
  const petName = booking.pets?.name ?? "—";
  const petSpecies = booking.pets?.species ?? "Autre";
  const durationLabel = DURATION_OPTIONS.find(d => d.value === booking.duration_minutes)?.label
    ?? `${booking.duration_minutes} min`;

  const handleCancel = () => {
    Alert.alert("Annuler la réservation", "Êtes-vous sûr ?", [
      { text: "Non", style: "cancel" },
      {
        text: "Oui, annuler",
        style: "destructive",
        onPress: () =>
          updateStatus.mutate(
            { id: booking.id, status: "cancelled" },
            { onSuccess: () => router.back() }
          ),
      },
    ]);
  };

  const canCancel = booking.status === "pending" || booking.status === "confirmed";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Détail de la réservation</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Status header card */}
        <View style={[styles.statusCard, { borderLeftColor: statusColor }]}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{STATUS_LABELS[booking.status]}</Text>
          </View>
          <Text style={styles.scheduledDate}>{formatScheduled(booking.scheduled_at)}</Text>
          {booking.status === "confirmed" && (
            <CountdownBadge scheduledAt={booking.scheduled_at} />
          )}
          {booking.status === "in_progress" && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>En cours</Text>
            </View>
          )}
        </View>

        {/* Professional info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Professionnel</Text>
          <Card padding="md">
            <TouchableOpacity
              style={styles.personRow}
              onPress={() => booking.professional?.id && router.push(`/(owner)/professional/${booking.professional.id}` as any)}
            >
              <Avatar uri={proAvatar} name={proName} size="md" />
              <View style={{ flex: 1 }}>
                <Text style={styles.personName}>{proName}</Text>
                {profType && (
                  <Text style={styles.personSub}>
                    {PROFESSION_EMOJIS[profType]} {PROFESSION_LABELS[profType]}
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Pet info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Animal</Text>
          <Card padding="md">
            <View style={styles.personRow}>
              <View style={styles.petIconBg}>
                <Text style={styles.petEmoji}>{PET_EMOJIS[petSpecies] ?? "🐾"}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.personName}>{petName}</Text>
                <Text style={styles.personSub}>{petSpecies}</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Booking details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails</Text>
          <Card padding="md" style={{ gap: 0 }}>
            {[
              { icon: "briefcase-outline", label: "Service", value: booking.service_type },
              { icon: "hourglass-outline", label: "Durée", value: durationLabel },
              {
                icon: "cash-outline", label: "Prix total",
                value: formatMAD(booking.total_price),
                highlight: true,
              },
            ].map((row, i, arr) => (
              <React.Fragment key={row.label}>
                <View style={styles.detailRow}>
                  <Ionicons
                    name={row.icon as any}
                    size={18}
                    color={row.highlight ? COLORS.primary : COLORS.textMuted}
                  />
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text style={[styles.detailValue, row.highlight && { color: COLORS.primary, fontWeight: "800" }]}>
                    {row.value}
                  </Text>
                </View>
                {i < arr.length - 1 && <View style={styles.divider} />}
              </React.Fragment>
            ))}
          </Card>
        </View>

        {/* Notes */}
        {booking.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Card padding="md">
              <Text style={styles.notesText}>{booking.notes}</Text>
            </Card>
          </View>
        )}

        {/* Actions */}
        <View style={[styles.section, { paddingBottom: SIZES.xxl }]}>
          {booking.status === "completed" && (
            <Button
              title="Laisser un avis"
              onPress={() => router.push(`/(owner)/booking/review?bookingId=${booking.id}&professionalName=${encodeURIComponent(proName)}` as any)}
              fullWidth
              size="lg"
            />
          )}
          {booking.professional?.user_id && (
            <Button
              title="Envoyer un message"
              onPress={() =>
                router.push({
                  pathname: "/(owner)/chat/[userId]" as any,
                  params: {
                    userId: booking.professional!.user_id,
                    name: proName,
                    avatar: proAvatar ?? "",
                    bookingId: booking.id,
                  },
                })
              }
              variant="outline"
              fullWidth
              size="lg"
              style={{ marginTop: booking.status === "completed" ? 8 : 0 }}
            />
          )}
          {booking.status === "cancelled" && (
            <Button
              title="Rebooker"
              onPress={() =>
                booking.professional?.id &&
                router.push({
                  pathname: "/(owner)/booking/create" as any,
                  params: {
                    professionalId: booking.professional.id,
                    professionalName: proName,
                    professionType: booking.professional.profession_type,
                    hourlyRate: String(booking.professional.hourly_rate),
                    services: "[]",
                    avatarUrl: proAvatar ?? "",
                  },
                })
              }
              fullWidth
              variant="outline"
              size="lg"
              style={{ marginTop: 8 }}
            />
          )}
          {canCancel && (
            <Button
              title="Annuler la réservation"
              onPress={handleCancel}
              variant="danger"
              fullWidth
              loading={updateStatus.isPending}
              style={{ marginTop: 8 }}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.md, paddingVertical: SIZES.sm,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  scroll: { gap: 0, paddingBottom: SIZES.xl },
  errorBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  errorEmoji: { fontSize: 48 },
  errorTitle: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary },
  statusCard: {
    backgroundColor: COLORS.surface, borderLeftWidth: 4, marginTop: 8,
    marginHorizontal: SIZES.lg, borderRadius: RADIUS.lg,
    padding: SIZES.md, gap: 8,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
  statusBadge: {
    alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  statusText: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: "#FFF" },
  scheduledDate: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary, textTransform: "capitalize" },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    alignSelf: "flex-start", backgroundColor: "#EFF6FF",
    borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 5,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#3B82F6" },
  liveText: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: "#3B82F6" },
  section: { paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, gap: 8 },
  sectionTitle: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  personRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  personName: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  personSub: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
  petIconBg: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: COLORS.surfaceTertiary, alignItems: "center", justifyContent: "center",
  },
  petEmoji: { fontSize: 24 },
  detailRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 10 },
  detailLabel: { flex: 1, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  detailValue: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textPrimary },
  divider: { height: 1, backgroundColor: "#F3F4F6" },
  notesText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 20 },
});
