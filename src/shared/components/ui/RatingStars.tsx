import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONT_SIZES } from "@core/config/constants";

interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: number;
  showCount?: boolean;
  compact?: boolean;
}

export function RatingStars({
  rating,
  count,
  size = 14,
  showCount = false,
  compact = false,
}: RatingStarsProps) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);

  return (
    <View style={styles.row}>
      {Array.from({ length: full }).map((_, i) => (
        <Ionicons key={`f${i}`} name="star" size={size} color="#F59E0B" />
      ))}
      {half && <Ionicons name="star-half" size={size} color="#F59E0B" />}
      {Array.from({ length: empty }).map((_, i) => (
        <Ionicons key={`e${i}`} name="star-outline" size={size} color="#D1D5DB" />
      ))}
      {!compact && (
        <Text style={[styles.value, { fontSize: size - 1 }]}>
          {rating.toFixed(1)}
        </Text>
      )}
      {showCount && count !== undefined && (
        <Text style={[styles.count, { fontSize: size - 2 }]}>({count})</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  value: { fontWeight: "700", color: COLORS.textPrimary, marginLeft: 2 },
  count: { color: COLORS.textMuted, marginLeft: 1 },
});
