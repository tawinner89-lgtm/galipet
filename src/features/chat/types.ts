export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  booking_id: string | null;
  content: string;
  read_at: string | null;
  created_at: string;
  isOptimistic?: boolean;
}

export interface ChatThread {
  otherUserId: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  otherUserRole: "owner" | "professional";
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  bookingId: string | null;
}
