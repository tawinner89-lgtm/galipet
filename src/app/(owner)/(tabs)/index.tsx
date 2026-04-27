import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import { useLocation } from "@features/search/hooks/useLocation";
import { useNearbyProfessionals } from "@features/search/hooks/useSearch";
import { useOwnerBookings } from "@features/booking/hooks/useBooking";
import { ProfessionalCard } from "@features/search/components/ProfessionalCard";
import { ProfessionalCardSkeleton } from "@shared/components/ui/SkeletonCard";
import { Avatar } from "@shared/components/ui/Avatar";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import {
  PROFESSION_LABELS,
  PROFESSION_EMOJIS,
  PROFESSION_COLORS,
} from "@features/search/types";
import { STATUS_LABELS, STATUS_COLORS, formatScheduled } from "@features/booking/types";
import { relativeTime } from "@shared/utils/relativeTime";
import type { ProfessionType } from "@shared/types/database";
import type { PetRow } from "@shared/types/database";
import type { BookingWithDetails } from "@features/booking/types";

// ── Pet avatar row ────────────────────────────────────────────────────────────
const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function PetBubble({ pet, onPress }: { pet: PetRow; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={pb.wrap} activeOpacity={0.8}>
      <View style={pb.circle}>
        <Text style={pb.emoji}>{PET_EMOJIS[pet.species] ?? "🐾"}</Text>
      </View>
      <Text style={pb.name} numberOfLines={1}>{pet.name}</Text>
    </TouchableOpacity>
  );
}

function AddPetBubble({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={pb.wrap} activeOpacity={0.8}>
      <View style={[pb.circle, pb.addCircle]}>
        <Ionicons name="add" size={22} color={COLORS.primary} />
      </View>
      <Text style={pb.name}>Ajouter</Text>
    </TouchableOpacity>
  );
}

const pb = StyleSheet.create({
  wrap:       { alignItems: "center", gap: 5, width: 64 },
  circle:     { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  addCircle:  { backgroundColor: COLORS.primaryLight, borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: "dashed" },
  emoji:      { fontSize: 26 },
  name:       { fontSize: FONT_SIZES.xs, fontWeight: "600", color: COLORS.textSecondary, textAlign: "center" },
});

// ── Quick action cards ────────────────────────────────────────────────────────
const ACTIONS = [
  { emoji: "🏥", label: "Vétérinaire",   gradient: ["#EEF2FF", "#DDD6FE"] as const, profession: "veterinarian" as ProfessionType },
  { emoji: "✂️", label: "Toiletteur",   gradient: ["#FCE7F3", "#FBCFE8"] as const, profession: "groomer"       as ProfessionType },
  { emoji: "🦮", label: "Promenade",    gradient: ["#ECFDF5", "#A7F3D0"] as const, profession: "walker"        as ProfessionType },
  { emoji: "🏡", label: "Pet Sitter",   gradient: ["#FEF3C7", "#FDE68A"] as const, profession: "sitter"        as ProfessionType },
];

function QuickAction({ action }: { action: typeof ACTIONS[number] }) {
  return (
    <TouchableOpacity
      onPress={() => router.push({ pathname: "/(owner)/(tabs)/search", params: { profession: action.profession } })}
      style={qa.wrap}
      activeOpacity={0.8}
    >
      <LinearGradient colors={action.gradient} style={qa.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Text style={qa.emoji}>{action.emoji}</Text>
        <Text style={qa.label}>{action.label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const qa = StyleSheet.create({
  wrap: { flex: 1 },
  grad: { borderRadius: RADIUS.xl, padding: SIZES.md, gap: 6, alignItems: "center", justifyContent: "center", height: 80 },
  emoji: { fontSize: 26 },
  label: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center" },
});

// ── Upcoming booking card ─────────────────────────────────────────────────────
function UpcomingCard({ booking }: { booking: BookingWithDetails }) {
  const proName = booking.professional?.users?.full_name ?? "Professionnel";
  const date = new Date(booking.scheduled_at).toLocaleDateString("fr-FR", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
  const color = STATUS_COLORS[booking.status];

  return (
    <TouchableOpacity
      style={uc.card}
      onPress={() => router.push(`/(owner)/booking/${booking.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={[uc.accent, { backgroundColor: color }]} />
      <View style={uc.content}>
        <View style={uc.row}>
          <Text style={uc.service}>{booking.service_type}</Text>
          <View style={[uc.badge, { backgroundColor: color + "22" }]}>
            <Text style={[uc.badgeText, { color }]}>{STATUS_LABELS[booking.status]}</Text>
          </View>
        </View>
        <Text style={uc.pro}>{proName}</Text>
        <Text style={uc.date}>{date}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

const uc = StyleSheet.create({
  card: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    overflow: "hidden", borderWidth: 1, borderColor: COLORS.border,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6 },
      android: { elevation: 1 },
    }),
  },
  accent:  { width: 4, height: "100%", alignSelf: "stretch" },
  content: { flex: 1, paddingVertical: 12, gap: 3 },
  row:     { flexDirection: "row", alignItems: "center", gap: 8 },
  service: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary, flex: 1 },
  badge:   { paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.full },
  badgeText: { fontSize: 10, fontWeight: "700" },
  pro:     { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  date:    { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});

// ── Tips section ──────────────────────────────────────────────────────────────
const TIPS = [
  { emoji: "💉", title: "Vaccinations à jour", desc: "Pensez aux rappels annuels et consultez votre vétérinaire régulièrement." },
  { emoji: "🏃", title: "Exercice quotidien", desc: "30 min de marche par jour pour votre chien améliore sa santé et son humeur." },
  { emoji: "🛁", title: "Toilettage régulier", desc: "Un toilettage mensuel prévient les problèmes de peau et garde le pelage brillant." },
];

function TipCard({ tip }: { tip: typeof TIPS[number] }) {
  return (
    <View style={tc.card}>
      <Text style={tc.emoji}>{tip.emoji}</Text>
      <Text style={tc.title}>{tip.title}</Text>
      <Text style={tc.desc}>{tip.desc}</Text>
    </View>
  );
}

const tc = StyleSheet.create({
  card: {
    width: 180, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SIZES.md, gap: 6, borderWidth: 1, borderColor: COLORS.border,
  },
  emoji: { fontSize: 28 },
  title: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  desc:  { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, lineHeight: 18 },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { profile, user } = useAuthStore();
  const { latitude, longitude, isLoading: locLoading } = useLocation();
  const [refreshing, setRefreshing] = useState(false);

  const { data: professionals = [], isLoading: proLoading, refetch: refetchPro } =
    useNearbyProfessionals(latitude, longitude, 15);

  const { data: pets = [], refetch: refetchPets } = useQuery<PetRow[]>({
    queryKey: ["pets", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await (supabase as any).from("pets").select("*").eq("owner_id", user.id);
      return (data ?? []) as PetRow[];
    },
    enabled: !!user?.id,
  });

  const { data: bookings = [], refetch: refetchBookings } = useOwnerBookings();

  const upcoming = bookings
    .filter((b) => (b.status === "pending" || b.status === "confirmed") && new Date(b.scheduled_at) > new Date())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
    .slice(0, 3);

  const topRated = [...professionals].sort((a, b) => b.rating - a.rating).slice(0, 6);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchPro(), refetchPets(), refetchBookings()]);
    setRefreshing(false);
  }, [refetchPro, refetchPets, refetchBookings]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "là";
  const firstPetName = pets[0]?.name ?? "votre animal";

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
            <View style={styles.locationRow}>
              <Ionicons name="location" size={13} color={COLORS.primary} />
              <Text style={styles.locationText}>
                {locLoading ? "Localisation…" : latitude ? "Position détectée" : "Localisation indisponible"}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push("/(owner)/(tabs)/profile")}>
            <Avatar uri={profile?.avatar_url} name={profile?.full_name} size="md" />
          </TouchableOpacity>
        </View>

        {/* Search shortcut */}
        <TouchableOpacity
          onPress={() => router.push("/(owner)/(tabs)/search")}
          style={styles.searchShortcut}
        >
          <Ionicons name="search" size={17} color={COLORS.textMuted} />
          <Text style={styles.searchPlaceholder}>Rechercher un professionnel…</Text>
          <View style={styles.filterIcon}>
            <Ionicons name="options-outline" size={17} color={COLORS.primary} />
          </View>
        </TouchableOpacity>

        {/* Pets row */}
        {(pets.length > 0) && (
          <View style={styles.petsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🐾 Mes animaux</Text>
              <TouchableOpacity onPress={() => router.push("/(owner)/(tabs)/profile")}>
                <Text style={styles.seeAll}>Gérer</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={pets}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingHorizontal: SIZES.lg }}
              renderItem={({ item }) => (
                <PetBubble pet={item} onPress={() => router.push(`/(owner)/pet/${item.id}` as any)} />
              )}
              ListFooterComponent={
                <AddPetBubble onPress={() => router.push("/(owner)/pet/add" as any)} />
              }
            />
          </View>
        )}

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Services populaires</Text>
          <View style={styles.qaGrid}>
            {ACTIONS.map((a) => <QuickAction key={a.profession} action={a} />)}
          </View>
        </View>

        {/* Top rated – horizontal list */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>⭐ Les mieux notés</Text>
            <TouchableOpacity onPress={() => router.push("/(owner)/(tabs)/search")}>
              <Text style={styles.seeAll}>Voir plus</Text>
            </TouchableOpacity>
          </View>
          {proLoading ? (
            <View style={styles.proListWrap}>
              <ProfessionalCardSkeleton />
              <ProfessionalCardSkeleton />
            </View>
          ) : topRated.length > 0 ? (
            <View style={styles.proListWrap}>
              {topRated.slice(0, 3).map((p) => (
                <ProfessionalCard key={p.id} professional={p} />
              ))}
            </View>
          ) : (
            <View style={styles.emptySection}>
              <Text style={styles.emptyText}>
                {locLoading ? "Recherche…" : "Aucun professionnel à proximité."}
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming bookings */}
        {upcoming.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📅 Prochaines réservations</Text>
              <TouchableOpacity onPress={() => router.push("/(owner)/(tabs)/bookings")}>
                <Text style={styles.seeAll}>Voir tout</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.upcomingList}>
              {upcoming.map((b) => <UpcomingCard key={b.id} booking={b} />)}
            </View>
          </View>
        )}

        {/* Tips */}
        <View style={[styles.section, { paddingBottom: SIZES.xl }]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>💡 Conseils pour votre animal</Text>
          </View>
          <FlatList
            horizontal
            data={TIPS}
            keyExtractor={(t) => t.title}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingRight: SIZES.lg }}
            renderItem={({ item }) => <TipCard tip={item} />}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  header:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center",
                      paddingHorizontal: SIZES.lg, paddingTop: SIZES.md, paddingBottom: SIZES.sm,
                      backgroundColor: COLORS.surface },
  greeting:         { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  locationRow:      { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  locationText:     { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  searchShortcut:   {
    flexDirection: "row", alignItems: "center",
    marginHorizontal: SIZES.lg, marginVertical: SIZES.sm,
    backgroundColor: COLORS.surfaceSecondary, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: SIZES.md, paddingVertical: 13, gap: 10,
  },
  searchPlaceholder: { flex: 1, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
  filterIcon:       {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center",
  },
  petsSection:      { backgroundColor: COLORS.surface, paddingTop: SIZES.md, paddingBottom: SIZES.md,
                      marginBottom: 8 },
  section:          { paddingHorizontal: SIZES.lg, marginBottom: SIZES.md },
  sectionHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle:     { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  seeAll:           { fontSize: FONT_SIZES.sm, color: COLORS.primary, fontWeight: "600" },
  qaGrid:           { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  proListWrap:      { gap: 0 },
  upcomingList:     { gap: 10 },
  emptySection:     { paddingVertical: SIZES.lg, alignItems: "center" },
  emptyText:        { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, textAlign: "center" },
});
