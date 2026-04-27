import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";

interface Props {
  bookingId: string;
  serviceType: string;
  scheduledAt: string;
  onPress?: () => void;
}

export function BookingContextBanner({ serviceType, scheduledAt, onPress }: Props) {
  const date = new Date(scheduledAt).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const inner = (
    <>
      <View style={styles.iconWrap}>
        <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
      </View>
      <View style={styles.info}>
        <Text style={styles.service} numberOfLines={1}>{serviceType}</Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      {onPress && <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
        {inner}
      </TouchableOpacity>
    );
  }

  return <View style={styles.container}>{inner}</View>;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    marginHorizontal: SIZES.md,
    marginVertical: 8,
    borderRadius: RADIUS.lg,
    padding: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 1 },
  service: { fontSize: FONT_SIZES.xs, fontWeight: "700", color: COLORS.primary },
  date: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});
