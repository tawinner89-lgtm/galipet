import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Clipboard, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONT_SIZES, RADIUS } from "@core/config/constants";
import type { ChatMessage } from "../types";

interface Props {
  message: ChatMessage;
  isMe: boolean;
}

export function MessageBubble({ message, isMe }: Props) {
  const time = new Date(message.created_at).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleLongPress = () => {
    Clipboard.setString(message.content);
  };

  const isRead = !!message.read_at;

  return (
    <TouchableOpacity
      onLongPress={handleLongPress}
      activeOpacity={0.85}
      style={[styles.row, isMe ? styles.rowMe : styles.rowThem]}
    >
      <View
        style={[
          styles.bubble,
          isMe ? styles.bubbleMe : styles.bubbleThem,
          message.isOptimistic && styles.optimistic,
        ]}
      >
        <Text style={[styles.text, isMe ? styles.textMe : styles.textThem]}>
          {message.content}
        </Text>
        <View style={styles.meta}>
          <Text style={[styles.time, isMe ? styles.timeMe : styles.timeThem]}>{time}</Text>
          {isMe && (
            <Ionicons
              name={isRead ? "checkmark-done" : "checkmark"}
              size={12}
              color={isRead ? "#93C5FD" : "rgba(255,255,255,0.6)"}
              style={styles.check}
            />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { marginVertical: 2, maxWidth: "78%" },
  rowMe: { alignSelf: "flex-end", alignItems: "flex-end" },
  rowThem: { alignSelf: "flex-start", alignItems: "flex-start" },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 4,
  },
  bubbleMe: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: "#F3F4F6",
    borderRadius: RADIUS.xl,
    borderBottomLeftRadius: 4,
  },
  optimistic: { opacity: 0.7 },
  text: { fontSize: FONT_SIZES.sm, lineHeight: 20 },
  textMe: { color: "#FFFFFF" },
  textThem: { color: COLORS.textPrimary },
  meta: { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-end" },
  time: { fontSize: 10 },
  timeMe: { color: "rgba(255,255,255,0.7)" },
  timeThem: { color: COLORS.textMuted },
  check: { marginLeft: 1 },
});
