import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import { Avatar } from "@shared/components/ui/Avatar";
import { Button } from "@shared/components/ui/Button";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import type { PetRow } from "@shared/types/database";

const SPECIES_OPTIONS = ["Chien", "Chat", "Lapin", "Oiseau", "Reptile", "Autre"];
const SPECIES_EMOJIS: Record<string, string> = {
  Chien: "🐕",
  Chat: "🐈",
  Lapin: "🐇",
  Oiseau: "🦜",
  Reptile: "🦎",
  Autre: "🐾",
};

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "number-pad" | "decimal-pad";
  multiline?: boolean;
}

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", multiline }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        style={[styles.input, multiline && styles.inputMultiline]}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
      />
    </View>
  );
}

export default function PetEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const isNew = id === "add";

  const { data: existingPet } = useQuery<PetRow | null>({
    queryKey: ["pet", id],
    queryFn: async () => {
      if (isNew) return null;
      const { data, error } = await (supabase as any)
        .from("pets")
        .select("*")
        .eq("id", id)
        .single();
      if (error) return null;
      return data as PetRow;
    },
    enabled: !isNew,
  });

  const [name, setName] = useState("");
  const [species, setSpecies] = useState("Chien");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    if (existingPet) {
      setName(existingPet.name ?? "");
      setSpecies(existingPet.species ?? "Chien");
      setBreed(existingPet.breed ?? "");
      setAge(existingPet.age != null ? String(existingPet.age) : "");
      setWeight(existingPet.weight != null ? String(existingPet.weight) : "");
      setMedicalNotes(existingPet.medical_notes ?? "");
      setPhotoUri(existingPet.photo_url ?? null);
    }
  }, [existingPet]);

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission requise", "Autorisez l'accès à la galerie photo.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Non authentifié");
      if (!name.trim()) throw new Error("Le nom de l'animal est requis");

      const payload = {
        owner_id: user.id,
        name: name.trim(),
        species,
        breed: breed.trim() || null,
        age: age ? parseInt(age, 10) : null,
        weight: weight ? parseFloat(weight) : null,
        medical_notes: medicalNotes.trim() || null,
        photo_url: photoUri ?? null,
      };

      if (isNew) {
        const { error } = await (supabase as any).from("pets").insert(payload);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await (supabase as any)
          .from("pets")
          .update(payload)
          .eq("id", id);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pets", user?.id] });
      router.back();
    },
    onError: (err: Error) => {
      Alert.alert("Erreur", err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any).from("pets").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pets", user?.id] });
      router.back();
    },
    onError: (err: Error) => {
      Alert.alert("Erreur", err.message);
    },
  });

  const handleDelete = () => {
    Alert.alert(
      `Supprimer ${name || "cet animal"}`,
      "Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: () => deleteMutation.mutate() },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isNew ? "Ajouter un animal" : "Modifier l'animal"}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Photo picker */}
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={handlePickPhoto} style={styles.photoBtn}>
            {photoUri ? (
              <Avatar uri={photoUri} name={name} size="xl" />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Text style={styles.photoEmoji}>{SPECIES_EMOJIS[species] ?? "🐾"}</Text>
              </View>
            )}
            <View style={styles.photoEditBadge}>
              <Ionicons name="camera" size={16} color="#FFF" />
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Appuyez pour changer la photo</Text>
        </View>

        {/* Name */}
        <Field
          label="Nom *"
          value={name}
          onChangeText={setName}
          placeholder="Ex: Médor, Mimi…"
        />

        {/* Species selector */}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Espèce *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.speciesRow}>
            {SPECIES_OPTIONS.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSpecies(s)}
                style={[styles.speciesChip, species === s && styles.speciesChipActive]}
              >
                <Text style={styles.speciesEmoji}>{SPECIES_EMOJIS[s]}</Text>
                <Text style={[styles.speciesText, species === s && styles.speciesTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Breed */}
        <Field
          label="Race"
          value={breed}
          onChangeText={setBreed}
          placeholder="Ex: Golden Retriever, Persan…"
        />

        {/* Age & weight */}
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Field
              label="Âge (ans)"
              value={age}
              onChangeText={setAge}
              placeholder="3"
              keyboardType="number-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Poids (kg)"
              value={weight}
              onChangeText={setWeight}
              placeholder="5.2"
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Medical notes */}
        <Field
          label="Notes médicales"
          value={medicalNotes}
          onChangeText={setMedicalNotes}
          placeholder="Allergies, traitements, particularités…"
          multiline
        />

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            title={isNew ? "Ajouter l'animal" : "Enregistrer les modifications"}
            onPress={() => saveMutation.mutate()}
            loading={saveMutation.isPending}
            fullWidth
          />
          {!isNew && (
            <Button
              title="Supprimer cet animal"
              onPress={handleDelete}
              variant="danger"
              loading={deleteMutation.isPending}
              fullWidth
              style={styles.deleteBtn}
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SIZES.md,
    paddingVertical: SIZES.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary },
  scroll: { padding: SIZES.lg, gap: 16 },
  photoSection: { alignItems: "center", gap: 8 },
  photoBtn: { position: "relative" },
  photoPlaceholder: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: COLORS.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: COLORS.border,
  },
  photoEmoji: { fontSize: 42 },
  photoEditBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: COLORS.surface,
  },
  photoHint: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  field: { gap: 6 },
  fieldLabel: {
    fontSize: FONT_SIZES.xs, color: COLORS.textMuted,
    fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1.5, borderColor: COLORS.border,
    borderRadius: RADIUS.md, paddingHorizontal: SIZES.md,
    paddingVertical: 12, fontSize: FONT_SIZES.base,
    color: COLORS.textPrimary, backgroundColor: COLORS.surface,
  },
  inputMultiline: { height: 100, textAlignVertical: "top", paddingTop: 10 },
  speciesRow: { gap: 8 },
  speciesChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: RADIUS.full, borderWidth: 1.5,
    borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  speciesChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  speciesEmoji: { fontSize: 16 },
  speciesText: { fontSize: FONT_SIZES.sm, fontWeight: "600", color: COLORS.textSecondary },
  speciesTextActive: { color: "#FFF" },
  twoCol: { flexDirection: "row", gap: 12 },
  actions: { gap: 12, marginTop: 8 },
  deleteBtn: { marginTop: 4 },
});
