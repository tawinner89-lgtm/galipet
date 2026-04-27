import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Avatar } from "@shared/components/ui/Avatar";
import { COLORS, FONT_SIZES, SIZES, RADIUS } from "@core/config/constants";
import { relativeTime } from "@shared/utils/relativeTime";
import type { ChatThread } from "../types";

const ROLE_LABELS: Record<string, string> = {
  owner: "Propriétaire",
  professional: "Professionnel",
};

interface Props {
  thread: ChatThread;
  onPress: () => void;
}

export function ChatThreadItem({ thread, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.avatarWrap}>
        <Avatar uri={thread.otherUserAvatar} name={thread.otherUserName} size="md" />
        {thread.unreadCount > 0 && (
          <View style={styles.unreadDot} />
        )}
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.name, thread.unreadCount > 0 && styles.nameBold]} numberOfLines={1}>
            {thread.otherUserName}
          </Text>
          <Text style={styles.time}>{relativeTime(thread.lastMessageAt)}</Text>
        </View>
        <View style={styles.bottomRow}>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{ROLE_LABELS[thread.otherUserRole] ?? thread.otherUserRole}</Text>
          </View>
          <Text
            style={[styles.lastMsg, thread.unreadCount > 0 && styles.lastMsgBold]}
            numberOfLines={1}
          >
            {thread.lastMessage}
          </Text>
          {thread.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{thread.unreadCount > 99 ? "99+" : thread.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SIZES.lg,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#F9FAFB",
    gap: 12,
  },
  avatarWrap: { position: "relative" },
  unreadDot: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  content: { flex: 1, gap: 4 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, fontWeight: "600", flex: 1 },
  nameBold: { fontWeight: "800" },
  time: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginLeft: 8 },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  roleBadge: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  roleText: { fontSize: 10, color: COLORS.primary, fontWeight: "600" },
  lastMsg: { flex: 1, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  lastMsgBold: { color: COLORS.textSecondary, fontWeight: "600" },
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  unreadText: { fontSize: 10, color: "#FFF", fontWeight: "800" },
});
