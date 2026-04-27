import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Card } from "@shared/components/ui/Card";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import {
  professionalOnboardingSchema,
  type ProfessionalOnboardingInput,
} from "@features/auth/schemas/authSchemas";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import type { ProfessionType } from "@shared/types/database";

interface ProfessionInfo {
  type: ProfessionType;
  emoji: string;
  label: string;
  defaultServices: string[];
}

const PROFESSIONS: ProfessionInfo[] = [
  {
    type: "veterinarian",
    emoji: "🏥",
    label: "Vétérinaire",
    defaultServices: ["Consultation", "Vaccination", "Chirurgie", "Urgences"],
  },
  {
    type: "trainer",
    emoji: "🎓",
    label: "Éducateur",
    defaultServices: ["Cours individuel", "Cours collectif", "Agility", "Obéissance"],
  },
  {
    type: "groomer",
    emoji: "✂️",
    label: "Toiletteur",
    defaultServices: ["Bain & Brushing", "Coupe", "Soins ongles", "Traitement anti-puces"],
  },
  {
    type: "sitter",
    emoji: "🏡",
    label: "Pet Sitter",
    defaultServices: ["Garde à domicile", "Garde chez moi", "Visites quotidiennes"],
  },
  {
    type: "walker",
    emoji: "🦮",
    label: "Promeneur",
    defaultServices: ["Promenade solo", "Promenade groupe", "Randonnée"],
  },
  {
    type: "insurance",
    emoji: "🛡️",
    label: "Assurance",
    defaultServices: ["Assurance santé", "Responsabilité civile", "Assurance voyage"],
  },
];

export default function OnboardingProfessionalScreen() {
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProfession, setSelectedProfession] = useState<ProfessionType | null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProfessionalOnboardingInput>({
    resolver: zodResolver(professionalOnboardingSchema),
    defaultValues: {
      experience_years: 0,
      hourly_rate: 25,
      services: [],
    },
  });

  const handleProfessionSelect = (profession: ProfessionInfo) => {
    setSelectedProfession(profession.type);
    setValue("profession_type", profession.type, { shouldValidate: true });
    setSelectedServices([]);
    setValue("services", [], { shouldValidate: true });
  };

  const toggleService = (service: string) => {
    const updated = selectedServices.includes(service)
      ? selectedServices.filter((s) => s !== service)
      : [...selectedServices, service];
    setSelectedServices(updated);
    setValue("services", updated, { shouldValidate: true });
  };

  const currentProfession = PROFESSIONS.find((p) => p.type === selectedProfession);

  const onSubmit = handleSubmit(async (data) => {
    if (!user) return;
    if (!supabase) {
      Alert.alert("Erreur", "Configuration Supabase manquante.");
      return;
    }
    setIsLoading(true);

    try {
      const { error } = await (supabase as any).from("professionals").insert({
        user_id: user.id,
        profession_type: data.profession_type,
        bio: data.bio,
        experience_years: Number(data.experience_years),
        hourly_rate: Number(data.hourly_rate),
        services: data.services,
      });

      if (error) {
        console.error("Professional insert error:", JSON.stringify(error));
        throw new Error(error.message);
      }

      router.replace("/(professional)/(tabs)");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur inattendue";
      console.error("Onboarding professional error:", message);
      Alert.alert("Erreur", message);
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Progress */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: "100%" }]} />
            </View>
            <Text style={styles.progressText}>Étape 2/2</Text>
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.emoji}>👨‍⚕️</Text>
            <Text style={styles.title}>Votre profil pro</Text>
            <Text style={styles.subtitle}>
              Complétez votre profil pour être visible par les propriétaires
            </Text>
          </View>

          {/* Profession selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Ma spécialité *</Text>
            <View style={styles.professionsGrid}>
              {PROFESSIONS.map((prof) => (
                <TouchableOpacity
                  key={prof.type}
                  onPress={() => handleProfessionSelect(prof)}
                  style={[
                    styles.profCard,
                    selectedProfession === prof.type && styles.profCardSelected,
                  ]}
                >
                  <Text style={styles.profEmoji}>{prof.emoji}</Text>
                  <Text
                    style={[
                      styles.profLabel,
                      selectedProfession === prof.type && styles.profLabelSelected,
                    ]}
                  >
                    {prof.label}
                  </Text>
                  {selectedProfession === prof.type && (
                    <View style={styles.profCheck}>
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            {errors.profession_type && (
              <Text style={styles.fieldError}>{errors.profession_type.message}</Text>
            )}
          </View>

          {/* Services offered */}
          {currentProfession && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Services proposés *</Text>
              <View style={styles.chipsContainer}>
                {currentProfession.defaultServices.map((service) => (
                  <TouchableOpacity
                    key={service}
                    onPress={() => toggleService(service)}
                    style={[
                      styles.chip,
                      selectedServices.includes(service) && styles.chipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedServices.includes(service) && styles.chipTextSelected,
                      ]}
                    >
                      {service}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.services && (
                <Text style={styles.fieldError}>{errors.services.message}</Text>
              )}
            </View>
          )}

          {/* Form fields */}
          <View style={styles.form}>
            <Controller
              control={control}
              name="bio"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Présentation *"
                  placeholder="Décrivez votre expérience, votre approche, pourquoi vous aimez travailler avec les animaux..."
                  multiline
                  numberOfLines={4}
                  style={{ height: 100, textAlignVertical: "top" }}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.bio?.message}
                />
              )}
            />

            <View style={styles.row}>
              <Controller
                control={control}
                name="experience_years"
                render={({ field: { onChange, value, onBlur } }) => (
                  <Input
                    label="Expérience (ans)"
                    placeholder="Ex: 5"
                    keyboardType="numeric"
                    containerStyle={{ flex: 1 }}
                    value={value?.toString()}
                    onChangeText={(v) => onChange(v ? Number(v) : 0)}
                    onBlur={onBlur}
                    error={errors.experience_years?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="hourly_rate"
                render={({ field: { onChange, value, onBlur } }) => (
                  <Input
                    label="Tarif horaire (€)"
                    placeholder="Ex: 30"
                    keyboardType="numeric"
                    containerStyle={{ flex: 1 }}
                    value={value?.toString()}
                    onChangeText={(v) => onChange(v ? Number(v) : 0)}
                    onBlur={onBlur}
                    error={errors.hourly_rate?.message}
                  />
                )}
              />
            </View>
          </View>

          {/* Verification notice */}
          <Card style={styles.verificationCard} padding="md">
            <View style={styles.verificationRow}>
              <View style={styles.verificationIcon}>
                <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.verificationText}>
                <Text style={styles.verificationTitle}>Vérification d'identité</Text>
                <Text style={styles.verificationDesc}>
                  Après votre inscription, notre équipe vérifiera vos diplômes et votre identité.
                  Le badge ✓ sera affiché sur votre profil.
                </Text>
              </View>
            </View>
          </Card>

          <Button
            title="Créer mon profil professionnel"
            onPress={onSubmit}
            loading={isLoading}
            fullWidth
            size="lg"
            style={styles.submitBtn}
          />

          <TouchableOpacity
            onPress={() => router.replace("/(professional)/(tabs)")}
            style={styles.skipBtn}
          >
            <Text style={styles.skipText}>Compléter plus tard</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  scroll: { flexGrow: 1, padding: SIZES.lg, paddingBottom: SIZES.xxl },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: SIZES.lg,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.surfaceTertiary,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: COLORS.primary, borderRadius: 3 },
  progressText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "600" },
  header: { alignItems: "center", marginBottom: SIZES.lg, gap: 8 },
  emoji: { fontSize: 48, marginBottom: 4 },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "800",
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
    textAlign: "center",
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: SIZES.md,
  },
  section: { marginBottom: SIZES.lg },
  sectionLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  professionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  profCard: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    position: "relative",
  },
  profCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  profEmoji: { fontSize: 28 },
  profLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: "600",
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  profLabelSelected: { color: COLORS.primary },
  profCheck: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldError: { fontSize: FONT_SIZES.xs, color: COLORS.error, marginTop: 4 },
  chipsContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  chipText: { fontSize: FONT_SIZES.sm, fontWeight: "500", color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.primary, fontWeight: "700" },
  form: { gap: 4, marginBottom: SIZES.md },
  row: { flexDirection: "row", gap: 12 },
  verificationCard: { marginBottom: SIZES.lg, backgroundColor: COLORS.primaryLight },
  verificationRow: { flexDirection: "row", gap: 12 },
  verificationIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(108,99,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  verificationText: { flex: 1 },
  verificationTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  verificationDesc: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  submitBtn: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
    marginBottom: SIZES.sm,
  },
  skipBtn: { alignItems: "center", paddingVertical: SIZES.sm },
  skipText: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, fontWeight: "500" },
});
