import React, { useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Avatar } from "@shared/components/ui/Avatar";
import { MessageBubble } from "./MessageBubble";
import { DateSeparator } from "./DateSeparator";
import { BookingContextBanner } from "./BookingContextBanner";
import { ChatInput } from "./ChatInput";
import { useChatMessages, useSendMessage, useMarkAsRead } from "../hooks/useChat";
import { useBookingDetail } from "@features/booking/hooks/useBooking";
import { useAuthStore } from "@features/auth/store/authStore";
import { COLORS, FONT_SIZES, SIZES } from "@core/config/constants";
import type { ChatMessage } from "../types";

interface Props {
  otherUserId: string;
  otherUserName: string;
  otherUserAvatar?: string | null;
  bookingId?: string | null;
  onPressBooking?: () => void;
}

type ListItem =
  | { kind: "message"; data: ChatMessage }
  | { kind: "separator"; date: string; id: string };

// messages are newest-first; separators inserted after each date group
// → in inverted FlatList separators appear visually above each group ✓
function buildItems(messages: ChatMessage[]): ListItem[] {
  const items: ListItem[] = [];
  let currentDate = "";
  for (const msg of messages) {
    const date = msg.created_at.split("T")[0];
    if (date !== currentDate) {
      if (currentDate) {
        items.push({ kind: "separator", date: currentDate, id: `sep-${currentDate}` });
      }
      currentDate = date;
    }
    items.push({ kind: "message", data: msg });
  }
  if (currentDate) {
    items.push({ kind: "separator", date: currentDate, id: `sep-${currentDate}-top` });
  }
  return items;
}

export function ChatView({
  otherUserId,
  otherUserName,
  otherUserAvatar,
  bookingId,
  onPressBooking,
}: Props) {
  const { user } = useAuthStore();
  const flatListRef = useRef<FlatList>(null);
  const prevLengthRef = useRef(0);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useChatMessages(otherUserId, bookingId);
  const sendMessage = useSendMessage();
  const markAsRead = useMarkAsRead();
  const { data: booking } = useBookingDetail(bookingId ?? null);

  const messages = useMemo(() => data?.pages.flatMap((p) => p) ?? [], [data]);
  const items = useMemo(() => buildItems(messages), [messages]);

  // Mark as read on mount
  useEffect(() => {
    if (otherUserId) markAsRead.mutate(otherUserId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherUserId]);

  // When new messages arrive, mark as read and scroll to latest
  useEffect(() => {
    const count = messages.length;
    if (count > prevLengthRef.current && prevLengthRef.current > 0) {
      markAsRead.mutate(otherUserId);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
    prevLengthRef.current = count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  const handleSend = useCallback(
    (text: string) => {
      sendMessage.mutate({ receiverId: otherUserId, content: text, bookingId: bookingId ?? null });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otherUserId, bookingId]
  );

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.kind === "separator") return <DateSeparator dateStr={item.date} />;
      return <MessageBubble message={item.data} isMe={item.data.sender_id === user?.id} />;
    },
    [user?.id]
  );

  const keyExtractor = useCallback(
    (item: ListItem) => (item.kind === "separator" ? item.id : item.data.id),
    []
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Avatar uri={otherUserAvatar ?? null} name={otherUserName} size="sm" />
        <Text style={styles.headerName} numberOfLines={1}>
          {otherUserName}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Booking context banner */}
        {bookingId && booking && (
          <BookingContextBanner
            bookingId={bookingId}
            serviceType={booking.service_type}
            scheduledAt={booking.scheduled_at}
            onPress={onPressBooking}
          />
        )}

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={items}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            inverted
            style={styles.flex}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onEndReached={() => hasNextPage && fetchNextPage()}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator
                  color={COLORS.textMuted}
                  style={styles.loadMore}
                />
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Démarrez la conversation ! 👋</Text>
              </View>
            }
          />
        )}

        <ChatInput onSend={handleSend} isSending={sendMessage.isPending} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SIZES.sm,
    paddingVertical: 10,
    gap: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerName: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingHorizontal: SIZES.md,
    paddingVertical: SIZES.sm,
    flexGrow: 1,
  },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadMore: { marginVertical: 16 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SIZES.xl,
    minHeight: 200,
  },
  emptyText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});
