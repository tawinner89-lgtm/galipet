import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useCreateReview } from "@features/reviews/hooks/useReviews";
import { Button } from "@shared/components/ui/Button";
import { Card } from "@shared/components/ui/Card";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";

function StarRatingInput({
  rating,
  onChange,
}: {
  rating: number;
  onChange: (r: number) => void;
}) {
  return (
    <View style={sr.row}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} style={sr.starBtn}>
          <Ionicons
            name={star <= rating ? "star" : "star-outline"}
            size={40}
            color={star <= rating ? "#FFB800" : COLORS.border}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

const sr = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, justifyContent: "center" },
  starBtn: { padding: 4 },
});

const RATING_LABELS = ["", "Très décevant", "Décevant", "Correct", "Bien", "Excellent !"];

export default function ReviewScreen() {
  const { bookingId, professionalName } = useLocalSearchParams<{
    bookingId: string;
    professionalName: string;
  }>();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const createReview = useCreateReview();

  const handleSubmit = () => {
    if (rating === 0) {
      Alert.alert("Note requise", "Veuillez attribuer une note avant de soumettre.");
      return;
    }
    createReview.mutate(
      { booking_id: bookingId, rating, comment },
      {
        onSuccess: () => setSubmitted(true),
        onError: (e: any) => Alert.alert("Erreur", e.message),
      }
    );
  };

  if (submitted) {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.successContainer}>
          <Text style={styles.successEmoji}>⭐</Text>
          <Text style={styles.successTitle}>Merci pour votre avis !</Text>
          <Text style={styles.successDesc}>
            Votre évaluation aide la communauté Gali'Pet à trouver les meilleurs professionnels.
          </Text>
          <Button
            title="Retour à mes réservations"
            onPress={() => router.replace("/(owner)/(tabs)/bookings" as any)}
            fullWidth
            style={{ marginTop: SIZES.md }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Laisser un avis</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text style={styles.proName}>{decodeURIComponent(professionalName ?? "")}</Text>
        <Text style={styles.subtitle}>Comment s'est passée votre expérience ?</Text>

        <Card padding="lg" style={styles.ratingCard}>
          <StarRatingInput rating={rating} onChange={setRating} />
          {rating > 0 && (
            <Text style={styles.ratingLabel}>{RATING_LABELS[rating]}</Text>
          )}
        </Card>

        <View style={styles.commentSection}>
          <Text style={styles.commentLabel}>Commentaire (optionnel)</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            style={styles.commentInput}
            placeholder="Décrivez votre expérience : ponctualité, qualité du service, communication…"
            placeholderTextColor={COLORS.textMuted}
            multiline
            numberOfLines={5}
            maxLength={1000}
          />
          <Text style={styles.charCount}>{comment.length}/1000</Text>
        </View>

        <Button
          title="Soumettre l'avis"
          onPress={handleSubmit}
          loading={createReview.isPending}
          disabled={rating === 0}
          fullWidth
          size="lg"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SIZES.md, paddingVertical: SIZES.sm,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary },
  scroll: { padding: SIZES.lg, gap: SIZES.lg },
  proName: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary, textAlign: "center" },
  subtitle: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center" },
  ratingCard: { alignItems: "center", gap: SIZES.sm },
  ratingLabel: {
    fontSize: FONT_SIZES.base, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center",
  },
  commentSection: { gap: 6 },
  commentLabel: {
    fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: "600",
    textTransform: "uppercase", letterSpacing: 0.5,
  },
  commentInput: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: RADIUS.lg,
    paddingHorizontal: SIZES.md, paddingTop: 12, paddingBottom: 12,
    fontSize: FONT_SIZES.sm, color: COLORS.textPrimary,
    backgroundColor: COLORS.surface, height: 120, textAlignVertical: "top",
  },
  charCount: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, textAlign: "right" },
  successContainer: {
    flex: 1, alignItems: "center", justifyContent: "center",
    padding: SIZES.xl, gap: SIZES.md,
  },
  successEmoji: { fontSize: 72 },
  successTitle: { fontSize: FONT_SIZES["2xl"], fontWeight: "900", color: COLORS.textPrimary, textAlign: "center" },
  successDesc: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center", lineHeight: 22 },
});
