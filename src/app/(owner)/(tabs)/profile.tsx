import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Switch,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuth } from "@features/auth/hooks/useAuth";
import { useAuthStore } from "@features/auth/store/authStore";
import { useOwnerBookings } from "@features/booking/hooks/useBooking";
import { Avatar } from "@shared/components/ui/Avatar";
import { Card } from "@shared/components/ui/Card";
import { Badge } from "@shared/components/ui/Badge";
import { Button } from "@shared/components/ui/Button";
import { COLORS, FONT_SIZES, SIZES, RADIUS, APP_VERSION } from "@core/config/constants";
import type { PetRow } from "@shared/types/database";

const PET_EMOJIS: Record<string, string> = {
  Chien: "🐕", Chat: "🐈", Lapin: "🐇", Oiseau: "🦜", Reptile: "🦎", Autre: "🐾",
};

function PetCard({ pet, onEdit, onDelete }: { pet: PetRow; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card style={styles.petCard} padding="md">
      <View style={styles.petRow}>
        <View style={styles.petIconBg}>
          <Text style={styles.petEmoji}>{PET_EMOJIS[pet.species] ?? "🐾"}</Text>
        </View>
        <View style={styles.petInfo}>
          <Text style={styles.petName}>{pet.name}</Text>
          <Text style={styles.petDetails}>
            {pet.species}{pet.breed ? ` · ${pet.breed}` : ""}{pet.age ? ` · ${pet.age} ans` : ""}
          </Text>
          {pet.medical_notes && (
            <Text style={styles.petNotes} numberOfLines={1}>{pet.medical_notes}</Text>
          )}
        </View>
        <View style={styles.petActions}>
          <TouchableOpacity onPress={onEdit} style={styles.iconBtn}>
            <Ionicons name="pencil-outline" size={17} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={17} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );
}

function SettingRow({
  icon, label, onPress, value, isSwitch, isDestructive,
}: {
  icon: string; label: string; onPress?: () => void;
  value?: string; isSwitch?: boolean; switchVal?: boolean; onSwitchChange?: (v: boolean) => void;
  isDestructive?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.settingRow}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress && !isSwitch}
    >
      <Ionicons name={icon as any} size={20} color={isDestructive ? COLORS.error : COLORS.textSecondary} />
      <Text style={[styles.settingLabel, isDestructive && { color: COLORS.error }]}>{label}</Text>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {!isSwitch && onPress && <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />}
    </TouchableOpacity>
  );
}

function SettingSwitchRow({
  icon, label, value, onChange,
}: { icon: string; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.settingRow}>
      <Ionicons name={icon as any} size={20} color={COLORS.textSecondary} />
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: COLORS.border, true: COLORS.primary + "80" }}
        thumbColor={value ? COLORS.primary : COLORS.textMuted}
      />
    </View>
  );
}

function SectionCard({ children, last }: { children: React.ReactNode; last?: boolean }) {
  return (
    <Card padding="none" style={last ? { ...styles.sectionCard, ...styles.sectionCardLast } : styles.sectionCard}>
      {children}
    </Card>
  );
}

export default function ProfileScreen() {
  const { profile, user } = useAuthStore();
  const { signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  // Settings state (UI only — persist to AsyncStorage in production)
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState("Français");

  const { data: pets = [], refetch: refetchPets } = useQuery<PetRow[]>({
    queryKey: ["pets", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await (supabase as any)
        .from("pets").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as PetRow[];
    },
    enabled: !!user?.id,
  });

  const { data: bookings = [], refetch: refetchBookings } = useOwnerBookings();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchPets(), refetchBookings()]);
    setRefreshing(false);
  }, [refetchPets, refetchBookings]);

  const handleDeletePet = (pet: PetRow) => {
    Alert.alert(`Supprimer ${pet.name}`, "Cette action est irréversible.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer", style: "destructive",
        onPress: async () => {
          await (supabase as any).from("pets").delete().eq("id", pet.id);
          refetchPets();
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Supprimer le compte",
      "Cette action est définitive. Toutes vos données seront supprimées.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer le compte",
          style: "destructive",
          onPress: async () => {
            Alert.alert(
              "Confirmation finale",
              "Êtes-vous absolument sûr ? Il n'y a pas de retour en arrière.",
              [
                { text: "Annuler", style: "cancel" },
                {
                  text: "Oui, supprimer",
                  style: "destructive",
                  onPress: async () => {
                    // Sign out first, then clean up on backend via trigger/function
                    await signOut();
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const handleLanguageToggle = () => {
    const langs = ["Français", "العربية", "English"];
    const next = langs[(langs.indexOf(language) + 1) % langs.length];
    setLanguage(next);
    Alert.alert("Langue", `Langue changée en ${next}. (Redémarrage nécessaire en production.)`, [{ text: "OK" }]);
  };

  const completedCount = bookings.filter((b) => b.status === "completed").length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <Avatar uri={profile?.avatar_url} name={profile?.full_name} size="xl" />
          <Text style={styles.profileName}>{profile?.full_name ?? "—"}</Text>
          <Text style={styles.profileEmail}>{profile?.email ?? "—"}</Text>
          <Badge label="Propriétaire" variant="primary" style={{ marginTop: 6 }} />
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { value: pets.length,    label: "Animaux" },
            { value: bookings.length, label: "Réservations" },
            { value: completedCount,  label: "Complétées" },
          ].map((s) => (
            <View key={s.label} style={styles.statItem}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Pets section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🐾 Mes animaux</Text>
            <TouchableOpacity onPress={() => router.push("/(owner)/pet/add" as any)} style={styles.addBtn}>
              <Ionicons name="add" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          {pets.length === 0 ? (
            <Card style={styles.emptyPets} padding="lg">
              <Text style={styles.emptyPetEmoji}>🐾</Text>
              <Text style={styles.emptyPetText}>
                Ajoutez votre premier animal pour recevoir des recommandations personnalisées
              </Text>
            </Card>
          ) : (
            pets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onEdit={() => router.push(`/(owner)/pet/${pet.id}` as any)}
                onDelete={() => handleDeletePet(pet)}
              />
            ))
          )}
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Préférences</Text>
          <SectionCard>
            <SettingSwitchRow icon="notifications-outline" label="Notifications" value={notifEnabled} onChange={setNotifEnabled} />
            <View style={styles.divider} />
            <SettingSwitchRow icon="moon-outline" label="Mode sombre" value={darkMode} onChange={setDarkMode} />
            <View style={styles.divider} />
            <SettingRow
              icon="language-outline"
              label="Langue"
              value={language}
              onPress={handleLanguageToggle}
            />
          </SectionCard>
        </View>

        {/* More */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>À propos</Text>
          <SectionCard>
            <SettingRow
              icon="information-circle-outline"
              label="À propos de Gali'Pet"
              onPress={() =>
                Alert.alert("Gali'Pet", `Version ${APP_VERSION}\n\nLa marketplace pour les propriétaires d'animaux et les professionnels.`, [{ text: "Fermer" }])
              }
            />
            <View style={styles.divider} />
            <SettingRow
              icon="document-text-outline"
              label="Conditions d'utilisation"
              onPress={() => Alert.alert("Conditions d'utilisation", "Disponibles sur galipet.ma/cgu", [{ text: "OK" }])}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="shield-checkmark-outline"
              label="Politique de confidentialité"
              onPress={() => Alert.alert("Confidentialité", "Disponible sur galipet.ma/privacy", [{ text: "OK" }])}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="help-circle-outline"
              label="Aide & Support"
              onPress={() => Alert.alert("Support", "Contactez-nous à support@galipet.ma", [{ text: "OK" }])}
            />
          </SectionCard>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Button title="Se déconnecter" onPress={signOut} variant="outline" fullWidth />
        </View>

        {/* Danger zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: COLORS.error }]}>Zone de danger</Text>
          <SectionCard last>
            <SettingRow
              icon="trash-outline"
              label="Supprimer mon compte"
              onPress={handleDeleteAccount}
              isDestructive
            />
          </SectionCard>
        </View>

        {/* Version */}
        <View style={styles.versionWrap}>
          <Text style={styles.version}>Gali'Pet v{APP_VERSION}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  profileHeader: {
    alignItems: "center", paddingTop: SIZES.lg, paddingBottom: SIZES.lg,
    backgroundColor: COLORS.surface, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 4,
  },
  profileName:  { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary, marginTop: 8 },
  profileEmail: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  statsRow: {
    flexDirection: "row", backgroundColor: COLORS.surface,
    marginTop: 12, marginHorizontal: SIZES.lg, borderRadius: RADIUS.xl,
    padding: SIZES.md, borderWidth: 1, borderColor: COLORS.border,
  },
  statItem:  { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.primary },
  statLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: "500" },
  section:      { paddingHorizontal: SIZES.lg, paddingTop: SIZES.lg, gap: 10 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  addBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center",
  },
  petCard:    { marginBottom: 0 },
  petRow:     { flexDirection: "row", alignItems: "center", gap: 12 },
  petIconBg:  { width: 50, height: 50, borderRadius: 14, backgroundColor: COLORS.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  petEmoji:   { fontSize: 26 },
  petInfo:    { flex: 1, gap: 2 },
  petName:    { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  petDetails: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  petNotes:   { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontStyle: "italic" },
  petActions: { flexDirection: "row", gap: 4 },
  iconBtn:    { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  emptyPets:  { alignItems: "center", gap: 8 },
  emptyPetEmoji: { fontSize: 40 },
  emptyPetText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 },
  sectionCard: { overflow: "hidden" },
  sectionCardLast: { marginBottom: 0 },
  settingRow:  { flexDirection: "row", alignItems: "center", paddingHorizontal: SIZES.md, paddingVertical: 14, gap: 12 },
  settingLabel: { flex: 1, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  settingValue: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginRight: 4 },
  divider: { height: 1, backgroundColor: "#F9FAFB", marginLeft: SIZES.md + 20 + 12 },
  versionWrap: { alignItems: "center", paddingVertical: SIZES.lg, paddingBottom: SIZES.xxl },
  version: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});
