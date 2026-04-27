import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useProfessionalDetail } from "@features/search/hooks/useSearch";
import { Avatar } from "@shared/components/ui/Avatar";
import { Badge } from "@shared/components/ui/Badge";
import { Button } from "@shared/components/ui/Button";
import { Card } from "@shared/components/ui/Card";
import { RatingStars } from "@shared/components/ui/RatingStars";
import { LoadingScreen } from "@shared/components/ui/LoadingScreen";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import {
  PROFESSION_LABELS,
  PROFESSION_EMOJIS,
  PROFESSION_COLORS,
} from "@features/search/types";
import type { ReviewItem } from "@features/search/types";

function RatingBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={ratingBarStyles.row}>
      <Text style={ratingBarStyles.label}>{label}★</Text>
      <View style={ratingBarStyles.track}>
        <View style={[ratingBarStyles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={ratingBarStyles.count}>{count}</Text>
    </View>
  );
}

const ratingBarStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  label: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, width: 22, textAlign: "right" },
  track: {
    flex: 1, height: 6, backgroundColor: "#F3F4F6", borderRadius: 3, overflow: "hidden",
  },
  fill: { height: "100%", backgroundColor: "#F59E0B", borderRadius: 3 },
  count: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, width: 20 },
});

function ReviewCard({ review }: { review: ReviewItem }) {
  const date = new Date(review.created_at).toLocaleDateString("fr-MA", {
    day: "numeric", month: "long", year: "numeric",
  });
  return (
    <View style={reviewStyles.card}>
      <View style={reviewStyles.header}>
        <Avatar uri={review.reviewer.avatar_url} name={review.reviewer.full_name} size="sm" />
        <View style={reviewStyles.meta}>
          <Text style={reviewStyles.name}>{review.reviewer.full_name}</Text>
          <RatingStars rating={review.rating} size={12} compact />
        </View>
        <Text style={reviewStyles.date}>{date}</Text>
      </View>
      {review.comment && (
        <Text style={reviewStyles.comment}>{review.comment}</Text>
      )}
    </View>
  );
}

const reviewStyles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 8,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  meta: { flex: 1, gap: 2 },
  name: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  date: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  comment: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 20 },
});

export default function ProfessionalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: professional, isLoading, isError } = useProfessionalDetail(id ?? null);

  const handleShare = async () => {
    if (!professional) return;
    await Share.share({
      message: `Découvrez ${professional.full_name} sur Gali'Pet — ${PROFESSION_LABELS[professional.profession_type]} à ${professional.hourly_rate} MAD/h`,
    });
  };

  if (isLoading) return <LoadingScreen />;
  if (isError || !professional) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={styles.errorText}>Professionnel introuvable</Text>
          <Button title="Retour" onPress={() => router.back()} variant="outline" size="sm" />
        </View>
      </SafeAreaView>
    );
  }

  const profColor = PROFESSION_COLORS[professional.profession_type];

  // Compute rating distribution from reviews (simplified)
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: professional.reviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero gradient header */}
        <LinearGradient
          colors={[profColor, profColor + "AA", "#F8F7FF"]}
          style={styles.hero}
        >
          <SafeAreaView edges={["top"]}>
            <View style={styles.heroNav}>
              <TouchableOpacity onPress={() => router.back()} style={styles.navBtn}>
                <Ionicons name="arrow-back" size={22} color="#FFF" />
              </TouchableOpacity>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/(owner)/chat/[userId]" as any,
                      params: {
                        userId: professional.user_id,
                        name: professional.full_name,
                        avatar: professional.avatar_url ?? "",
                      },
                    })
                  }
                  style={styles.navBtn}
                >
                  <Ionicons name="chatbubble-outline" size={20} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleShare} style={styles.navBtn}>
                  <Ionicons name="share-outline" size={22} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* Avatar floating over hero */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarContainer}>
            <Avatar uri={professional.avatar_url} name={professional.full_name} size="xl" />
            {professional.is_verified && (
              <View style={styles.verifiedIcon}>
                <Ionicons name="checkmark-circle" size={26} color={COLORS.success} />
              </View>
            )}
          </View>

          <Text style={styles.name}>{professional.full_name}</Text>

          <View style={styles.profBadgeRow}>
            <View style={[styles.profBadge, { backgroundColor: profColor + "20" }]}>
              <Text style={styles.profBadgeEmoji}>{PROFESSION_EMOJIS[professional.profession_type]}</Text>
              <Text style={[styles.profBadgeText, { color: profColor }]}>
                {PROFESSION_LABELS[professional.profession_type]}
              </Text>
            </View>
            {professional.is_verified && (
              <Badge label="Vérifié ✓" variant="success" />
            )}
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{professional.rating.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Note</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{professional.rating_count}</Text>
              <Text style={styles.statLabel}>Avis</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{professional.experience_years}</Text>
              <Text style={styles.statLabel}>Ans exp.</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: COLORS.primary }]}>{professional.hourly_rate}</Text>
              <Text style={styles.statLabel}>MAD/h</Text>
            </View>
          </View>
        </View>

        {/* Bio */}
        {professional.bio && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>À propos</Text>
            <Text style={styles.bio}>{professional.bio}</Text>
          </View>
        )}

        {/* Services */}
        {professional.services.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Services proposés</Text>
            <View style={styles.servicesWrap}>
              {professional.services.map((s) => (
                <Badge key={s} label={s} variant="primary" size="md" />
              ))}
            </View>
          </View>
        )}

        {/* Ratings breakdown */}
        {professional.rating_count > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Évaluations</Text>
            <Card padding="md">
              <View style={styles.ratingOverview}>
                <View style={styles.ratingBig}>
                  <Text style={styles.ratingBigValue}>{professional.rating.toFixed(1)}</Text>
                  <RatingStars rating={professional.rating} size={16} />
                  <Text style={styles.ratingBigCount}>{professional.rating_count} avis</Text>
                </View>
                <View style={styles.ratingBars}>
                  {ratingCounts.map(({ star, count }) => (
                    <RatingBar
                      key={star}
                      label={`${star}`}
                      count={count}
                      total={professional.rating_count}
                    />
                  ))}
                </View>
              </View>
            </Card>
          </View>
        )}

        {/* Reviews */}
        {professional.reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Derniers avis</Text>
            <Card padding="md">
              {professional.reviews.slice(0, 5).map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </Card>
          </View>
        )}

        {/* Spacer for FAB */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating CTA */}
      <View style={styles.fab}>
        <SafeAreaView edges={["bottom"]}>
          <View style={styles.fabInner}>
            <View>
              <Text style={styles.fabPrice}>{professional.hourly_rate} MAD/h</Text>
              <Text style={styles.fabPriceLabel}>Tarif horaire</Text>
            </View>
            <Button
              title="Réserver maintenant"
              onPress={() =>
                router.push({
                  pathname: "/(owner)/booking/create" as any,
                  params: {
                    professionalId: professional.id,
                    professionalName: professional.full_name,
                    professionType: professional.profession_type,
                    hourlyRate: String(professional.hourly_rate),
                    services: JSON.stringify(professional.services),
                    avatarUrl: professional.avatar_url ?? "",
                  },
                })
              }
              size="md"
              style={styles.fabBtn}
            />
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  scroll: { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  errorContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  errorEmoji: { fontSize: 48 },
  errorText: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary },
  hero: { height: 160 },
  heroNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.sm,
  },
  navBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  avatarSection: {
    alignItems: "center",
    backgroundColor: COLORS.surface,
    marginTop: -50,
    paddingTop: 0,
    paddingBottom: SIZES.lg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 8,
  },
  avatarContainer: { position: "relative" },
  verifiedIcon: {
    position: "absolute", bottom: 0, right: 0,
    backgroundColor: COLORS.surface,
    borderRadius: 13,
  },
  name: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  profBadgeRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  profBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  profBadgeEmoji: { fontSize: 14 },
  profBadgeText: { fontSize: FONT_SIZES.xs, fontWeight: "700" },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: SIZES.lg,
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.xl,
    padding: 14,
    gap: 0,
  },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statDivider: { width: 1, backgroundColor: COLORS.border },
  statValue: { fontSize: FONT_SIZES.lg, fontWeight: "800", color: COLORS.textPrimary },
  statLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  section: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.md,
    marginTop: 8,
    gap: 12,
  },
  sectionTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  bio: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 22 },
  servicesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  ratingOverview: { flexDirection: "row", gap: 16, alignItems: "center" },
  ratingBig: { alignItems: "center", gap: 4, minWidth: 72 },
  ratingBigValue: { fontSize: FONT_SIZES["3xl"], fontWeight: "900", color: COLORS.textPrimary },
  ratingBigCount: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  ratingBars: { flex: 1 },
  fab: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12 },
      android: { elevation: 12 },
    }),
  },
  fabInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.md,
  },
  fabPrice: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.primary },
  fabPriceLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  fabBtn: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
});
