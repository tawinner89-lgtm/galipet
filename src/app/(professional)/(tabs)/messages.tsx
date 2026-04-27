import React from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ChatThreadItem } from "@features/chat/components/ChatThreadItem";
import { useChatThreads } from "@features/chat/hooks/useChat";
import { LoadingScreen } from "@shared/components/ui/LoadingScreen";
import { COLORS, FONT_SIZES, SIZES } from "@core/config/constants";

export default function ProfessionalMessagesScreen() {
  const { data: threads, isLoading } = useChatThreads();

  if (isLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>
      <FlatList
        data={threads ?? []}
        keyExtractor={(t) => t.otherUserId}
        renderItem={({ item }) => (
          <ChatThreadItem
            thread={item}
            onPress={() =>
              router.push({
                pathname: "/(professional)/chat/[userId]" as any,
                params: {
                  userId: item.otherUserId,
                  name: item.otherUserName,
                  avatar: item.otherUserAvatar ?? "",
                  bookingId: item.bookingId ?? "",
                },
              })
            }
          />
        )}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>💬</Text>
            <Text style={styles.emptyTitle}>Aucun message</Text>
            <Text style={styles.emptyDesc}>
              Vos conversations avec les propriétaires d'animaux apparaîtront ici.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.md,
    paddingBottom: SIZES.sm,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  title: { fontSize: FONT_SIZES.xl, fontWeight: "800", color: COLORS.textPrimary },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: SIZES.xl, marginTop: 80 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.textPrimary },
  emptyDesc: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: "center", lineHeight: 22 },
});
