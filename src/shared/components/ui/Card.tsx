import React from "react";
import { View, StyleSheet, ViewStyle, Platform } from "react-native";
import { COLORS, RADIUS, SIZES } from "@core/config/constants";

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: "none" | "sm" | "md" | "lg";
  elevated?: boolean;
}

export function Card({ children, style, padding = "md", elevated = true }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated && styles.elevated,
        padding !== "none" && styles[`padding_${padding}`],
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  elevated: {
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  padding_sm: { padding: SIZES.sm },
  padding_md: { padding: SIZES.md },
  padding_lg: { padding: SIZES.lg },
});
