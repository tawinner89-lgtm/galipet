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
import * as ImagePicker from "expo-image-picker";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Card } from "@shared/components/ui/Card";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import {
  ownerOnboardingSchema,
  type OwnerOnboardingInput,
} from "@features/auth/schemas/authSchemas";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";

const SPECIES = ["Chien", "Chat", "Lapin", "Oiseau", "Reptile", "Rongeur", "Autre"];

interface SpeciesChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function SpeciesChip({ label, selected, onPress }: SpeciesChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function OnboardingOwnerScreen() {
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OwnerOnboardingInput>({
    resolver: zodResolver(ownerOnboardingSchema),
    defaultValues: { species: "" },
  });

  const selectedSpecies = watch("species");

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const onSubmit = handleSubmit(async (data) => {
    if (!user) return;
    if (!supabase) {
      Alert.alert("Erreur", "Configuration Supabase manquante.");
      return;
    }
    setIsLoading(true);

    try {
      let photoUrl: string | null = null;

      if (photoUri) {
        const ext = photoUri.split(".").pop() ?? "jpg";
        const fileName = `${user.id}_${Date.now()}.${ext}`;
        const formData = new FormData();
        formData.append("file", {
          uri: photoUri,
          name: fileName,
          type: `image/${ext}`,
        } as unknown as Blob);

        const { data: uploadData, error: uploadError } = await (supabase as any).storage
          .from("pet-photos")
          .upload(fileName, formData);

        if (uploadError) {
          console.warn("Photo upload failed (non-fatal):", uploadError.message);
        } else if (uploadData) {
          const { data: urlData } = (supabase as any).storage
            .from("pet-photos")
            .getPublicUrl(uploadData.path);
          photoUrl = urlData.publicUrl;
        }
      }

      const { error } = await (supabase as any).from("pets").insert({
        owner_id: user.id,
        name: data.pet_name,
        species: data.species,
        breed: data.breed ?? null,
        age: data.age ? Number(data.age) : null,
        weight: data.weight ? Number(data.weight) : null,
        medical_notes: data.medical_notes ?? null,
        photo_url: photoUrl,
      });

      if (error) {
        console.error("Pet insert error:", JSON.stringify(error));
        throw new Error(error.message);
      }

      router.replace("/(owner)/(tabs)");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur inattendue";
      console.error("Onboarding owner error:", message);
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
            <Text style={styles.emoji}>🐾</Text>
            <Text style={styles.title}>Présentez votre animal</Text>
            <Text style={styles.subtitle}>
              Nous utilisons ces informations pour vous trouver les meilleurs professionnels
            </Text>
          </View>

          {/* Photo picker */}
          <Card style={styles.photoCard} padding="md">
            <TouchableOpacity
              onPress={pickImage}
              style={styles.photoPicker}
            >
              {photoUri ? (
                <View style={styles.photoPreview}>
                  <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
                  <Text style={styles.photoSelectedText}>Photo sélectionnée</Text>
                  <Text style={styles.photoChangeText}>Toucher pour changer</Text>
                </View>
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
                  <Text style={styles.photoPlaceholderText}>
                    Ajouter une photo
                  </Text>
                  <Text style={styles.photoOptionalText}>(optionnel)</Text>
                </View>
              )}
            </TouchableOpacity>
          </Card>

          {/* Pet form */}
          <View style={styles.form}>
            <Controller
              control={control}
              name="pet_name"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Nom de l'animal *"
                  placeholder="Ex: Luna, Max, Milo..."
                  leftIcon="paw-outline"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.pet_name?.message}
                />
              )}
            />

            {/* Species selector */}
            <View style={styles.speciesSection}>
              <Text style={styles.fieldLabel}>Espèce *</Text>
              <View style={styles.chipsContainer}>
                {SPECIES.map((sp) => (
                  <SpeciesChip
                    key={sp}
                    label={sp}
                    selected={selectedSpecies === sp}
                    onPress={() => setValue("species", sp, { shouldValidate: true })}
                  />
                ))}
              </View>
              {errors.species && (
                <Text style={styles.fieldError}>{errors.species.message}</Text>
              )}
            </View>

            <Controller
              control={control}
              name="breed"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Race"
                  placeholder="Ex: Labrador, Siamois..."
                  leftIcon="search-outline"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />

            <View style={styles.row}>
              <Controller
                control={control}
                name="age"
                render={({ field: { onChange, value, onBlur } }) => (
                  <Input
                    label="Âge (ans)"
                    placeholder="Ex: 3"
                    keyboardType="numeric"
                    containerStyle={{ flex: 1 }}
                    value={value?.toString()}
                    onChangeText={(v) => onChange(v ? Number(v) : undefined)}
                    onBlur={onBlur}
                    error={errors.age?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="weight"
                render={({ field: { onChange, value, onBlur } }) => (
                  <Input
                    label="Poids (kg)"
                    placeholder="Ex: 8.5"
                    keyboardType="decimal-pad"
                    containerStyle={{ flex: 1 }}
                    value={value?.toString()}
                    onChangeText={(v) => onChange(v ? Number(v) : undefined)}
                    onBlur={onBlur}
                    error={errors.weight?.message}
                  />
                )}
              />
            </View>

            <Controller
              control={control}
              name="medical_notes"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Notes médicales"
                  placeholder="Allergies, traitements en cours, besoins spéciaux..."
                  multiline
                  numberOfLines={3}
                  style={{ height: 80, textAlignVertical: "top" }}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
          </View>

          <Button
            title="Finaliser mon inscription"
            onPress={onSubmit}
            loading={isLoading}
            fullWidth
            size="lg"
            style={styles.submitBtn}
          />

          <TouchableOpacity
            onPress={() => router.replace("/(owner)/(tabs)")}
            style={styles.skipBtn}
          >
            <Text style={styles.skipText}>Passer cette étape</Text>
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
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: "600",
  },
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
  photoCard: { marginBottom: SIZES.md },
  photoPicker: {
    height: 100,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  photoPreview: { alignItems: "center", gap: 4 },
  photoSelectedText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.success,
  },
  photoChangeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
  },
  photoPlaceholder: { alignItems: "center", gap: 4 },
  photoPlaceholderText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },
  photoOptionalText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
  },
  form: { gap: 4, marginBottom: SIZES.md },
  speciesSection: { marginBottom: SIZES.sm },
  fieldLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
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
  chipText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  chipTextSelected: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  fieldError: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.error,
    marginTop: 4,
  },
  row: { flexDirection: "row", gap: 12 },
  submitBtn: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
    marginBottom: SIZES.sm,
  },
  skipBtn: { alignItems: "center", paddingVertical: SIZES.sm },
  skipText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontWeight: "500",
  },
});
