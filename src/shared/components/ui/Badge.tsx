import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { COLORS, FONT_SIZES, RADIUS } from "@core/config/constants";

type BadgeVariant = "primary" | "success" | "warning" | "error" | "info" | "neutral";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  style?: ViewStyle;
  dot?: boolean;
}

const variantColors: Record<BadgeVariant, { bg: string; text: string }> = {
  primary: { bg: COLORS.primaryLight, text: COLORS.primary },
  success: { bg: "#DCFCE7", text: "#15803D" },
  warning: { bg: "#FEF3C7", text: "#92400E" },
  error: { bg: "#FEE2E2", text: "#B91C1C" },
  info: { bg: "#DBEAFE", text: "#1D4ED8" },
  neutral: { bg: "#F3F4F6", text: COLORS.textSecondary },
};

export function Badge({ label, variant = "neutral", size = "sm", style, dot }: BadgeProps) {
  const colors = variantColors[variant];
  const isSmall = size === "sm";

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.bg },
        isSmall ? styles.sm : styles.md,
        style,
      ]}
    >
      {dot && (
        <View style={[styles.dot, { backgroundColor: colors.text }]} />
      )}
      <Text style={[styles.text, { color: colors.text, fontSize: isSmall ? FONT_SIZES.xs : FONT_SIZES.sm }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RADIUS.full,
    gap: 4,
    alignSelf: "flex-start",
  },
  sm: { paddingHorizontal: 8, paddingVertical: 3 },
  md: { paddingHorizontal: 12, paddingVertical: 5 },
  text: { fontWeight: "600" },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
