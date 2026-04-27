import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet, ViewStyle } from "react-native";
import { COLORS, RADIUS, SIZES } from "@core/config/constants";

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

function Skeleton({ width = "100%", height = 14, borderRadius = RADIUS.sm, style }: SkeletonProps) {
  const anim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);

  return (
    <Animated.View
      style={[
        { width: width as number, height, borderRadius, backgroundColor: "#E5E7EB", opacity: anim },
        style,
      ]}
    />
  );
}

export function ProfessionalCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Skeleton width={56} height={56} borderRadius={28} />
        <View style={styles.headerText}>
          <Skeleton width="60%" height={14} />
          <Skeleton width="40%" height={11} style={{ marginTop: 6 }} />
          <Skeleton width="30%" height={11} style={{ marginTop: 4 }} />
        </View>
        <Skeleton width={50} height={20} borderRadius={RADIUS.full} />
      </View>
      <View style={styles.tags}>
        <Skeleton width={60} height={24} borderRadius={RADIUS.full} />
        <Skeleton width={80} height={24} borderRadius={RADIUS.full} />
        <Skeleton width={70} height={24} borderRadius={RADIUS.full} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SIZES.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  header: { flexDirection: "row", gap: 12 },
  headerText: { flex: 1, gap: 2 },
  tags: { flexDirection: "row", gap: 8 },
});
