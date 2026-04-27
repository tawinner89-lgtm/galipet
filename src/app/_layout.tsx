import "../global.css";
import React, { useEffect } from "react";
import { Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@core/providers/QueryProvider";
import { AuthProvider } from "@core/providers/AuthProvider";
import { useAuthStore } from "@features/auth/store/authStore";
import { LoadingScreen } from "@shared/components/ui/LoadingScreen";
import { ErrorBoundary } from "@shared/components/ErrorBoundary";
import { NetworkStatus } from "@shared/components/NetworkStatus";
let useNotificationListener: () => void = () => {};
let requestNotificationPermissions: () => Promise<void> = async () => {};
try {
  const notif = require("@features/notifications/hooks/useNotifications");
  useNotificationListener = notif.useNotificationListener;
  requestNotificationPermissions = notif.requestNotificationPermissions;
} catch {}

function RootNavigator() {
  const { isInitialized, session, profile } = useAuthStore();
  const segments = useSegments();
  useNotificationListener();

  useEffect(() => {
    if (session) {
      try { requestNotificationPermissions(); } catch {}
    }
  }, [session]);

  useEffect(() => {
    if (!isInitialized) return;

    if (!session) {
      router.replace("/(auth)/welcome");
      return;
    }

    if (!profile) return;

    // Don't redirect while the user is completing onboarding
    const currentScreen = segments[segments.length - 1] as string | undefined;
    if (
      currentScreen === "onboarding-owner" ||
      currentScreen === "onboarding-professional"
    ) {
      return;
    }

    // Already inside the correct root group — don't redirect on every tab press
    if (profile.role === "owner" && segments[0] === "(owner)") return;
    if (profile.role !== "owner" && segments[0] === "(professional)") return;

    if (profile.role === "owner") {
      router.replace("/(owner)/(tabs)");
    } else {
      router.replace("/(professional)/(tabs)");
    }
  }, [isInitialized, session, profile, segments]);

  if (!isInitialized) {
    return <LoadingScreen message="Démarrage de Gali'Pet..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(owner)" />
      <Stack.Screen name="(professional)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <QueryProvider>
            <AuthProvider>
              <StatusBar style="auto" />
              <RootNavigator />
              <NetworkStatus />
            </AuthProvider>
          </QueryProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
