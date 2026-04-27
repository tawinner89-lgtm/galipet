import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Avatar } from "@shared/components/ui/Avatar";
import { Badge } from "@shared/components/ui/Badge";
import { RatingStars } from "@shared/components/ui/RatingStars";
import { Button } from "@shared/components/ui/Button";
import { COLORS, FONT_SIZES, RADIUS, SIZES } from "@core/config/constants";
import { PROFESSION_LABELS, PROFESSION_EMOJIS, PROFESSION_COLORS } from "../types";
import type { NearbyProfessional } from "../types";

interface ProfessionalCardProps {
  professional: NearbyProfessional;
  onBook?: () => void;
  compact?: boolean;
}

export function ProfessionalCard({ professional: p, onBook, compact = false }: ProfessionalCardProps) {
  const profColor = PROFESSION_COLORS[p.profession_type];

  const handlePress = () => {
    router.push(`/(owner)/professional/${p.id}`);
  };

  if (compact) {
    return (
      <TouchableOpacity onPress={handlePress} activeOpacity={0.85} style={styles.compactCard}>
        <Avatar uri={p.avatar_url} name={p.full_name} size="sm" />
        <View style={styles.compactInfo}>
          <Text style={styles.compactName} numberOfLines={1}>{p.full_name}</Text>
          <Text style={styles.compactProf}>{PROFESSION_EMOJIS[p.profession_type]} {PROFESSION_LABELS[p.profession_type]}</Text>
          <RatingStars rating={p.rating} size={11} compact />
        </View>
        <Text style={styles.compactRate}>{p.hourly_rate} MAD</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.88} style={styles.card}>
      {/* Header row */}
      <View style={styles.header}>
        <View style={styles.avatarWrapper}>
          <Avatar uri={p.avatar_url} name={p.full_name} size="lg" />
          {p.is_verified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            </View>
          )}
        </View>

        <View style={styles.headerInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{p.full_name}</Text>
          </View>

          <View style={styles.profRow}>
            <View style={[styles.profDot, { backgroundColor: profColor }]} />
            <Text style={[styles.profLabel, { color: profColor }]}>
              {PROFESSION_EMOJIS[p.profession_type]} {PROFESSION_LABELS[p.profession_type]}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <RatingStars rating={p.rating} count={p.rating_count} size={13} showCount />
          </View>

          <View style={styles.metaRow}>
            {p.distance_km > 0 && (
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
                <Text style={styles.metaText}>{p.distance_km.toFixed(1)} km</Text>
              </View>
            )}
            <View style={styles.metaItem}>
              <Ionicons name="briefcase-outline" size={12} color={COLORS.textMuted} />
              <Text style={styles.metaText}>{p.experience_years} ans exp.</Text>
            </View>
          </View>
        </View>

        <View style={styles.priceBox}>
          <Text style={styles.priceValue}>{p.hourly_rate}</Text>
          <Text style={styles.priceCurrency}>MAD/h</Text>
        </View>
      </View>

      {/* Services */}
      {p.services.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.servicesRow}
        >
          {p.services.slice(0, 4).map((s) => (
            <Badge key={s} label={s} variant="primary" size="sm" />
          ))}
          {p.services.length > 4 && (
            <Badge label={`+${p.services.length - 4}`} variant="neutral" size="sm" />
          )}
        </ScrollView>
      )}

      {/* CTA */}
      <Button
        title="Réserver"
        onPress={onBook ?? handlePress}
        size="sm"
        fullWidth
        style={styles.bookBtn}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SIZES.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    gap: 12,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10 },
      android: { elevation: 2 },
    }),
  },
  header: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  avatarWrapper: { position: "relative" },
  verifiedBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
  },
  headerInfo: { flex: 1, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary, flex: 1 },
  profRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  profDot: { width: 6, height: 6, borderRadius: 3 },
  profLabel: { fontSize: FONT_SIZES.xs, fontWeight: "600" },
  statsRow: { marginTop: 1 },
  metaRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  priceBox: { alignItems: "flex-end" },
  priceValue: { fontSize: FONT_SIZES.lg, fontWeight: "800", color: COLORS.primary },
  priceCurrency: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: -2 },
  servicesRow: { gap: 6, paddingVertical: 2 },
  bookBtn: { marginTop: 0 },
  // compact
  compactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  compactInfo: { flex: 1, gap: 2 },
  compactName: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  compactProf: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  compactRate: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.primary },
});
