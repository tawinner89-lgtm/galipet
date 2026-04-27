import React, { useEffect, useRef, useState, useCallback } from "react";
import { Animated, StyleSheet, Text, View, AppState, AppStateStatus, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FONT_SIZES } from "@core/config/constants";

async function ping(): Promise<boolean> {
  try {
    const res = await fetch("https://clients3.google.com/generate_204", {
      method: "HEAD",
      cache: "no-store",
    });
    return res.status === 204 || res.ok;
  } catch {
    return false;
  }
}

const BANNER_H = 36;

export function NetworkStatus() {
  const insets = useSafeAreaInsets();
  const [offline, setOffline] = useState(false);
  const [mounted, setMounted] = useState(false);
  const slideAnim = useRef(new Animated.Value(-(BANNER_H + insets.top))).current;
  const appState   = useRef<AppStateStatus>(AppState.currentState);
  const timerRef   = useRef<ReturnType<typeof setInterval> | null>(null);

  const animate = useCallback((show: boolean) => {
    Animated.spring(slideAnim, {
      toValue: show ? 0 : -(BANNER_H + insets.top),
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  }, [slideAnim, insets.top]);

  const check = useCallback(async () => {
    const online = await ping();
    setOffline((prev) => {
      if (prev !== !online) animate(!online);
      return !online;
    });
  }, [animate]);

  useEffect(() => {
    setMounted(true);
    check();
    timerRef.current = setInterval(check, 30_000);
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      if (next === "active" && appState.current !== "active") check();
      appState.current = next;
    });
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      sub.remove();
    };
  }, [check]);

  if (!mounted) return null;

  return (
    <Animated.View
      style={[
        styles.banner,
        {
          paddingTop: insets.top,
          height: BANNER_H + insets.top,
          transform: [{ translateY: slideAnim }],
        },
      ]}
      pointerEvents="none"
    >
      <Ionicons name="cloud-offline-outline" size={14} color="#FFF" />
      <Text style={styles.text}>Pas de connexion Internet</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#F59E0B",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: 8,
    gap: 6,
    zIndex: 9999,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4 },
      android: { elevation: 8 },
    }),
  },
  text: { fontSize: FONT_SIZES.xs, color: "#FFF", fontWeight: "700" },
});
