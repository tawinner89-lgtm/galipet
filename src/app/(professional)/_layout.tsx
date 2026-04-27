import React from "react";
import { Stack } from "expo-router";
import { COLORS } from "@core/config/constants";

export default function ProfessionalLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.surface },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="chat/[userId]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
    </Stack>
  );
}
