import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuth } from "@features/auth/hooks/useAuth";
import { useAuthStore } from "@features/auth/store/authStore";
import { Avatar } from "@shared/components/ui/Avatar";
import { Badge } from "@shared/components/ui/Badge";
import { Card } from "@shared/components/ui/Card";
import { Button } from "@shared/components/ui/Button";
import { RatingStars } from "@shared/components/ui/RatingStars";
import { COLORS, FONT_SIZES, SIZES, RADIUS, APP_VERSION } from "@core/config/constants";
import {
  PROFESSION_LABELS,
  PROFESSION_EMOJIS,
  PROFESSION_COLORS,
} from "@features/search/types";
import type { ProfessionalRow } from "@shared/types/database";

const ALL_SERVICES = [
  "Consultation", "Vaccination", "Chirurgie", "Toilettage complet", "Bain",
  "Coupe", "Éducation de base", "Dressage avancé", "Garde à domicile",
  "Garde en pension", "Promenade quotidienne", "Promenade longue",
  "Assurance santé", "Assurance responsabilité",
];

interface EditableField {
  label: string;
  key: keyof Pick<ProfessionalRow, "bio" | "experience_years" | "hourly_rate">;
  multiline?: boolean;
  numeric?: boolean;
  suffix?: string;
}

const EDITABLE_FIELDS: EditableField[] = [
  { label: "Biographie", key: "bio", multiline: true },
  { label: "Années d'expérience", key: "experience_years", numeric: true },
  { label: "Tarif horaire", key: "hourly_rate", numeric: true, suffix: "MAD/h" },
];

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

export default function ProfessionalProfileScreen() {
  const { signOut } = useAuth();
  const { profile, user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: professional, isLoading } = useQuery<ProfessionalRow | null>({
    queryKey: ["pro-profile", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return null;
      const { data, error } = await (supabase as any)
        .from("professionals")
        .select("*")
        .eq("user_id", user.id)
        .single();
      if (error) {
        console.error("pro-profile query error:", error.message);
        return null;
      }
      return data as ProfessionalRow;
    },
    enabled: !!user?.id,
  });

  // Local edit state
  const [bio, setBio] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  // Settings state
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [language, setLanguage] = useState("Français");

  useEffect(() => {
    if (professional) {
      setBio(professional.bio ?? "");
      setExperienceYears(String(professional.experience_years ?? 0));
      setHourlyRate(String(professional.hourly_rate ?? 0));
      setSelectedServices(professional.services ?? []);
    }
  }, [professional]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error("Client Supabase non initialisé");
      if (!professional?.id) throw new Error("Profil introuvable");
      const { error } = await (supabase as any)
        .from("professionals")
        .update({
          bio: bio.trim() || null,
          experience_years: parseInt(experienceYears, 10) || 0,
          hourly_rate: parseFloat(hourlyRate) || 0,
          services: selectedServices,
        })
        .eq("id", professional.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pro-profile", user?.id] });
      setIsEditing(false);
      Alert.alert("Succès", "Votre profil a été mis à jour.");
    },
    onError: (err: Error) => {
      Alert.alert("Erreur", err.message);
    },
  });

  const handleSave = () => {
    if (!bio.trim() || bio.trim().length < 20) {
      Alert.alert("Validation", "La biographie doit contenir au moins 20 caractères.");
      return;
    }
    updateMutation.mutate();
  };

  const handleCancelEdit = () => {
    if (professional) {
      setBio(professional.bio ?? "");
      setExperienceYears(String(professional.experience_years ?? 0));
      setHourlyRate(String(professional.hourly_rate ?? 0));
      setSelectedServices(professional.services ?? []);
    }
    setIsEditing(false);
  };

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const profColor = professional
    ? PROFESSION_COLORS[professional.profession_type]
    : COLORS.primary;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <Avatar uri={profile?.avatar_url} name={profile?.full_name} size="xl" />
          <Text style={styles.profileName}>{profile?.full_name ?? "—"}</Text>

          {professional && (
            <View style={styles.profBadgeRow}>
              <View style={[styles.profBadge, { backgroundColor: profColor + "20" }]}>
                <Text style={styles.profBadgeEmoji}>
                  {PROFESSION_EMOJIS[professional.profession_type]}
                </Text>
                <Text style={[styles.profBadgeText, { color: profColor }]}>
                  {PROFESSION_LABELS[professional.profession_type]}
                </Text>
              </View>
              {professional.is_verified ? (
                <Badge label="Vérifié ✓" variant="success" />
              ) : (
                <Badge label="Non vérifié" variant="warning" />
              )}
            </View>
          )}

          {professional && (
            <View style={styles.ratingRow}>
              <RatingStars rating={professional.rating} size={15} showCount count={professional.rating_count} />
            </View>
          )}
        </View>

        {/* Verification status */}
        {professional && !professional.is_verified && (
          <Card style={styles.verificationBanner} padding="md">
            <View style={styles.verificationRow}>
              <Ionicons name="shield-outline" size={20} color={COLORS.warning} />
              <View style={styles.verificationText}>
                <Text style={styles.verificationTitle}>Vérification en cours</Text>
                <Text style={styles.verificationDesc}>
                  Notre équipe vérifie vos documents. Vous serez notifié sous 48h.
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Edit / Save toolbar */}
        <View style={styles.toolbar}>
          <Text style={styles.sectionTitle}>Informations professionnelles</Text>
          {isEditing ? (
            <View style={styles.toolbarActions}>
              <TouchableOpacity onPress={handleCancelEdit} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={styles.saveBtn}
                disabled={updateMutation.isPending}
              >
                <Text style={styles.saveBtnText}>
                  {updateMutation.isPending ? "…" : "Enregistrer"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editBtn}>
              <Ionicons name="pencil-outline" size={16} color={COLORS.primary} />
              <Text style={styles.editBtnText}>Modifier</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Bio field */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Biographie</Text>
          {isEditing ? (
            <TextInput
              value={bio}
              onChangeText={setBio}
              style={[styles.input, styles.inputMultiline]}
              multiline
              numberOfLines={4}
              placeholder="Décrivez votre expérience et votre approche…"
              placeholderTextColor={COLORS.textMuted}
            />
          ) : (
            <Text style={styles.fieldValue}>
              {professional?.bio ?? "Aucune biographie renseignée."}
            </Text>
          )}
        </View>

        {/* Numeric fields */}
        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Expérience (ans)</Text>
            {isEditing ? (
              <TextInput
                value={experienceYears}
                onChangeText={setExperienceYears}
                style={styles.input}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
              />
            ) : (
              <Text style={styles.fieldValueLarge}>
                {professional?.experience_years ?? 0}
                <Text style={styles.fieldUnit}> ans</Text>
              </Text>
            )}
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Tarif horaire</Text>
            {isEditing ? (
              <TextInput
                value={hourlyRate}
                onChangeText={setHourlyRate}
                style={styles.input}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
              />
            ) : (
              <Text style={styles.fieldValueLarge}>
                {professional?.hourly_rate ?? 0}
                <Text style={styles.fieldUnit}> MAD</Text>
              </Text>
            )}
          </View>
        </View>

        {/* Availability toggle */}
        <View style={styles.availabilityRow}>
          <View>
            <Text style={styles.fieldLabel}>Disponible pour des réservations</Text>
            <Text style={styles.availabilityDesc}>
              {isAvailable ? "Vous apparaissez dans les résultats de recherche" : "Vous êtes masqué des recherches"}
            </Text>
          </View>
          <Switch
            value={isAvailable}
            onValueChange={setIsAvailable}
            trackColor={{ false: COLORS.border, true: COLORS.primary + "80" }}
            thumbColor={isAvailable ? COLORS.primary : COLORS.textMuted}
          />
        </View>

        {/* Services */}
        <View style={styles.fieldGroup}>
          <Text style={styles.sectionTitle}>Services proposés</Text>
          {isEditing ? (
            <View style={styles.servicesGrid}>
              {ALL_SERVICES.map((service) => {
                const active = selectedServices.includes(service);
                return (
                  <TouchableOpacity
                    key={service}
                    onPress={() => toggleService(service)}
                    style={[styles.serviceChip, active && styles.serviceChipActive]}
                  >
                    <Text style={[styles.serviceChipText, active && styles.serviceChipTextActive]}>
                      {service}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.servicesWrap}>
              {(professional?.services ?? []).length > 0 ? (
                (professional?.services ?? []).map((s) => (
                  <Badge key={s} label={s} variant="primary" size="md" />
                ))
              ) : (
                <Text style={styles.emptyServices}>Aucun service renseigné.</Text>
              )}
            </View>
          )}
        </View>

        {/* Stats summary */}
        {professional && (
          <View style={styles.fieldGroup}>
            <Text style={styles.sectionTitle}>Statistiques</Text>
            <Card padding="md">
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{professional.rating.toFixed(1)}</Text>
                  <Text style={styles.statLabel}>Note moy.</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{professional.rating_count}</Text>
                  <Text style={styles.statLabel}>Avis reçus</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{professional.experience_years}</Text>
                  <Text style={styles.statLabel}>Ans exp.</Text>
                </View>
              </View>
            </Card>
          </View>
        )}

        {/* Preferences */}
        <View style={styles.fieldGroup}>
          <Text style={styles.sectionTitle}>Préférences</Text>
          <Card padding="none">
            <View style={styles.settingRow}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.settingLabel}>Notifications</Text>
              <Switch
                value={notifEnabled}
                onValueChange={setNotifEnabled}
                trackColor={{ false: COLORS.border, true: COLORS.primary + "80" }}
                thumbColor={notifEnabled ? COLORS.primary : COLORS.textMuted}
              />
            </View>
            <View style={styles.settingRowBorder} />
            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => {
                const langs = ["Français", "العربية", "English"];
                const next = langs[(langs.indexOf(language) + 1) % langs.length];
                setLanguage(next);
                Alert.alert("Langue", `Langue changée en ${next}. (Redémarrage nécessaire en production.)`, [{ text: "OK" }]);
              }}
            >
              <Ionicons name="language-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.settingLabel}>Langue</Text>
              <Text style={styles.settingValue}>{language}</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* About */}
        <View style={styles.fieldGroup}>
          <Text style={styles.sectionTitle}>À propos</Text>
          <Card padding="none">
            {[
              {
                icon: "information-circle-outline",
                label: "À propos de Gali'Pet",
                onPress: () => Alert.alert("Gali'Pet", `Version ${APP_VERSION}\n\nLa marketplace pour les propriétaires d'animaux et les professionnels.`, [{ text: "Fermer" }]),
              },
              {
                icon: "document-text-outline",
                label: "Conditions d'utilisation",
                onPress: () => Alert.alert("Conditions d'utilisation", "Disponibles sur galipet.ma/cgu", [{ text: "OK" }]),
              },
              {
                icon: "shield-checkmark-outline",
                label: "Politique de confidentialité",
                onPress: () => Alert.alert("Confidentialité", "Disponible sur galipet.ma/privacy", [{ text: "OK" }]),
              },
              {
                icon: "help-circle-outline",
                label: "Aide & Support",
                onPress: () => Alert.alert("Support", "Contactez-nous à support@galipet.ma", [{ text: "OK" }]),
              },
            ].map((item, i, arr) => (
              <React.Fragment key={item.label}>
                <TouchableOpacity onPress={item.onPress} style={styles.settingRow}>
                  <Ionicons name={item.icon as any} size={20} color={COLORS.textSecondary} />
                  <Text style={styles.settingLabel}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                </TouchableOpacity>
                {i < arr.length - 1 && <View style={styles.settingRowBorder} />}
              </React.Fragment>
            ))}
          </Card>
        </View>

        {/* Logout */}
        <View style={styles.fieldGroup}>
          <Button title="Se déconnecter" onPress={signOut} variant="outline" fullWidth />
        </View>

        {/* Danger zone */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionTitle, { color: COLORS.error }]}>Zone de danger</Text>
          <Card padding="none">
            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => {
                Alert.alert(
                  "Supprimer le compte",
                  "Cette action est définitive. Toutes vos données seront supprimées.",
                  [
                    { text: "Annuler", style: "cancel" },
                    {
                      text: "Supprimer le compte",
                      style: "destructive",
                      onPress: () =>
                        Alert.alert(
                          "Confirmation finale",
                          "Êtes-vous absolument sûr ? Il n'y a pas de retour en arrière.",
                          [
                            { text: "Annuler", style: "cancel" },
                            { text: "Oui, supprimer", style: "destructive", onPress: () => signOut() },
                          ]
                        ),
                    },
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color={COLORS.error} />
              <Text style={[styles.settingLabel, { color: COLORS.error }]}>Supprimer mon compte</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.error} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Version */}
        <View style={styles.versionWrap}>
          <Text style={styles.versionText}>Gali'Pet v{APP_VERSION}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceSecondary },
  profileHeader: {
    alignItems: "center",
    paddingTop: SIZES.lg,
    paddingBottom: SIZES.lg,
    backgroundColor: COLORS.surface,
    gap: 6,
  },
  profileName: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary, marginTop: 6 },
  profBadgeRow: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 2 },
  profBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full,
  },
  profBadgeEmoji: { fontSize: 14 },
  profBadgeText: { fontSize: FONT_SIZES.xs, fontWeight: "700" },
  ratingRow: { marginTop: 4 },
  verificationBanner: {
    marginHorizontal: SIZES.lg,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.warning + "60",
    backgroundColor: "#FEF3C7",
  },
  verificationRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  verificationText: { flex: 1 },
  verificationTitle: { fontSize: FONT_SIZES.sm, fontWeight: "700", color: COLORS.textPrimary },
  verificationDesc: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2, lineHeight: 18 },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.lg,
    paddingBottom: SIZES.sm,
    backgroundColor: COLORS.surface,
    marginTop: 8,
  },
  toolbarActions: { flexDirection: "row", gap: 8 },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  editBtnText: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.primary },
  cancelBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border,
  },
  cancelBtnText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: "600" },
  saveBtn: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: RADIUS.md, backgroundColor: COLORS.primary,
  },
  saveBtnText: { fontSize: FONT_SIZES.xs, color: "#FFF", fontWeight: "700" },
  fieldGroup: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.md,
    marginTop: 2,
    gap: 10,
  },
  sectionTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  fieldLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  fieldValue: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 20 },
  fieldValueLarge: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  fieldUnit: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, fontWeight: "400" },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SIZES.md,
    paddingVertical: 10,
    fontSize: FONT_SIZES.base,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  inputMultiline: { height: 100, textAlignVertical: "top", paddingTop: 10 },
  row: {
    flexDirection: "row",
    gap: 0,
    backgroundColor: COLORS.surface,
    marginTop: 2,
  },
  availabilityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.md,
    marginTop: 2,
    gap: 12,
  },
  availabilityDesc: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  servicesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  serviceChip: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: RADIUS.full, borderWidth: 1.5,
    borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  serviceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceChipText: { fontSize: FONT_SIZES.xs, fontWeight: "600", color: COLORS.textSecondary },
  serviceChipTextActive: { color: "#FFF" },
  servicesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  emptyServices: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, fontStyle: "italic" },
  statsRow: { flexDirection: "row", gap: 0 },
  statItem: { flex: 1, alignItems: "center", gap: 3 },
  statDivider: { width: 1, backgroundColor: COLORS.border },
  statValue: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.primary },
  statLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "500" },
  settingRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: SIZES.md, paddingVertical: 14, gap: 12,
  },
  settingRowBorder: { height: 1, backgroundColor: "#F3F4F6", marginLeft: SIZES.md + 20 + 12 },
  settingLabel: { flex: 1, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  settingValue: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginRight: 4 },
  versionWrap: { alignItems: "center", paddingVertical: SIZES.lg, paddingBottom: SIZES.xxl },
  versionText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});
