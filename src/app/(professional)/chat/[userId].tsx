import React from "react";
import { useLocalSearchParams } from "expo-router";
import { ChatView } from "@features/chat/components/ChatView";

export default function ProfessionalChatScreen() {
  const { userId, name, avatar, bookingId } = useLocalSearchParams<{
    userId: string;
    name: string;
    avatar?: string;
    bookingId?: string;
  }>();

  if (!userId) return null;

  const bId = bookingId && bookingId !== "" ? bookingId : null;

  return (
    <ChatView
      otherUserId={userId}
      otherUserName={name ?? "Utilisateur"}
      otherUserAvatar={avatar || null}
      bookingId={bId}
    />
  );
}
