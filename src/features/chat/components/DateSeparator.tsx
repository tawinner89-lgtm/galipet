import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, FONT_SIZES } from "@core/config/constants";
import { messageDateLabel } from "@shared/utils/relativeTime";

interface Props {
  dateStr: string;
}

export function DateSeparator({ dateStr }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.line} />
      <Text style={styles.label}>{messageDateLabel(dateStr)}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  line: { flex: 1, height: 1, backgroundColor: "#E5E7EB" },
  label: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: "600",
    textTransform: "capitalize",
  },
});
