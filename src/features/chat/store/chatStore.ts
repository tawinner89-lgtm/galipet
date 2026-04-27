import { create } from "zustand";

interface ChatState {
  activeChatUserId: string | null;
  typingUsers: Set<string>;
  setActiveChatUserId: (id: string | null) => void;
  setUserTyping: (userId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeChatUserId: null,
  typingUsers: new Set(),
  setActiveChatUserId: (id) => set({ activeChatUserId: id }),
  setUserTyping: (userId, isTyping) =>
    set((state) => {
      const next = new Set(state.typingUsers);
      if (isTyping) next.add(userId);
      else next.delete(userId);
      return { typingUsers: next };
    }),
}));
