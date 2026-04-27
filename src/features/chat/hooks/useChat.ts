import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@core/lib/supabase";
import { useAuthStore } from "@features/auth/store/authStore";
import type { ChatThread, ChatMessage } from "../types";

const PAGE_SIZE = 50;

export function useChatThreads() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery<ChatThread[]>({
    queryKey: ["chat-threads", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return [];

      const { data: messages, error } = await (supabase as any)
        .from("messages")
        .select(`
          id, sender_id, receiver_id, booking_id, content, read_at, created_at,
          sender:users!messages_sender_id_fkey(id, full_name, avatar_url, role),
          receiver:users!messages_receiver_id_fkey(id, full_name, avatar_url, role)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (error || !messages) return [];

      const threadMap = new Map<string, ChatThread>();

      for (const msg of messages as any[]) {
        const isMe = msg.sender_id === user.id;
        const other = isMe ? msg.receiver : msg.sender;
        if (!other) continue;

        const key = other.id;
        if (threadMap.has(key)) continue;

        const unreadCount = (messages as any[]).filter(
          (m: any) => m.sender_id === other.id && m.receiver_id === user.id && !m.read_at
        ).length;

        threadMap.set(key, {
          otherUserId: other.id,
          otherUserName: other.full_name,
          otherUserAvatar: other.avatar_url,
          otherUserRole: other.role,
          lastMessage: msg.content,
          lastMessageAt: msg.created_at,
          unreadCount,
          bookingId: msg.booking_id,
        });
      }

      return Array.from(threadMap.values());
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (!supabase) return;
    if (!user?.id) return;

    let channel: any;
    try {
      channel = (supabase as any)
        .channel(`threads:${user.id}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          (payload: any) => {
            const msg = payload.new;
            if (msg.sender_id === user.id || msg.receiver_id === user.id) {
              queryClient.invalidateQueries({ queryKey: ["chat-threads", user.id] });
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "messages" },
          () => queryClient.invalidateQueries({ queryKey: ["chat-threads", user.id] })
        )
        .subscribe();
    } catch (e) {
      console.warn("useChatThreads: realtime subscription failed:", e);
    }

    return () => {
      if (channel) {
        try { (supabase as any).removeChannel(channel); } catch {}
      }
    };
  }, [user?.id, queryClient]);

  return query;
}

export function useChatMessages(otherUserId: string | null, bookingId?: string | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useInfiniteQuery<ChatMessage[]>({
    queryKey: ["chat-messages", user?.id, otherUserId, bookingId],
    queryFn: async ({ pageParam = 0 }) => {
      if (!supabase || !user?.id || !otherUserId) return [];

      let q = (supabase as any)
        .from("messages")
        .select("id, sender_id, receiver_id, booking_id, content, read_at, created_at")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`
        )
        .order("created_at", { ascending: false })
        .range(
          (pageParam as number) * PAGE_SIZE,
          (pageParam as number) * PAGE_SIZE + PAGE_SIZE - 1
        );

      if (bookingId) q = q.eq("booking_id", bookingId);

      const { data, error } = await q;
      if (error) return [];
      return (data ?? []) as ChatMessage[];
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage: ChatMessage[], allPages: ChatMessage[][]) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
    enabled: !!user?.id && !!otherUserId,
  });

  useEffect(() => {
    if (!supabase) return;
    if (!user?.id || !otherUserId) return;

    let channel: any;
    try {
      channel = (supabase as any)
        .channel(`messages:${user.id}:${otherUserId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `receiver_id=eq.${user.id}`,
          },
          (payload: any) => {
            const msg = payload.new;
            if (msg.sender_id === otherUserId) {
              queryClient.setQueryData(
                ["chat-messages", user.id, otherUserId, bookingId ?? null],
                (old: any) => {
                  if (!old) return old;
                  const firstPage = old.pages[0] ?? [];
                  return { ...old, pages: [[msg, ...firstPage], ...old.pages.slice(1)] };
                }
              );
              queryClient.invalidateQueries({ queryKey: ["chat-threads", user.id] });
            }
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("useChatMessages: realtime subscription failed:", e);
    }

    return () => {
      if (channel) {
        try { (supabase as any).removeChannel(channel); } catch {}
      }
    };
  }, [user?.id, otherUserId, bookingId, queryClient]);

  return query;
}

export function useSendMessage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      receiverId,
      content,
      bookingId,
    }: {
      receiverId: string;
      content: string;
      bookingId?: string | null;
    }) => {
      const { data, error } = await (supabase as any)
        .from("messages")
        .insert({
          sender_id: user!.id,
          receiver_id: receiverId,
          content,
          booking_id: bookingId ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as ChatMessage;
    },
    onMutate: async ({ receiverId, content, bookingId }) => {
      const queryKey = ["chat-messages", user?.id, receiverId, bookingId ?? null];
      await queryClient.cancelQueries({ queryKey });

      const optimistic: ChatMessage = {
        id: `optimistic-${Date.now()}`,
        sender_id: user!.id,
        receiver_id: receiverId,
        booking_id: bookingId ?? null,
        content,
        read_at: null,
        created_at: new Date().toISOString(),
        isOptimistic: true,
      };

      queryClient.setQueryData(queryKey, (old: any) => {
        if (!old) return old;
        const firstPage = old.pages[0] ?? [];
        return { ...old, pages: [[optimistic, ...firstPage], ...old.pages.slice(1)] };
      });

      return { optimistic, queryKey };
    },
    onSuccess: (real, _, context) => {
      if (!context) return;
      queryClient.setQueryData(context.queryKey, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: ChatMessage[]) =>
            page.map((m) => (m.id === context.optimistic.id ? real : m))
          ),
        };
      });
      queryClient.invalidateQueries({ queryKey: ["chat-threads", user?.id] });
    },
    onError: (_, __, context) => {
      if (!context) return;
      queryClient.setQueryData(context.queryKey, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: ChatMessage[]) =>
            page.filter((m) => m.id !== context.optimistic.id)
          ),
        };
      });
    },
  });
}

export function useMarkAsRead() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (senderId: string) => {
      await (supabase as any)
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("receiver_id", user!.id)
        .eq("sender_id", senderId)
        .is("read_at", null);
    },
    onSuccess: (_, senderId) => {
      queryClient.invalidateQueries({ queryKey: ["chat-threads", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["chat-messages", user?.id, senderId] });
      queryClient.invalidateQueries({ queryKey: ["unread-count", user?.id] });
    },
  });
}

export function useUnreadCount() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery<number>({
    queryKey: ["unread-count", user?.id],
    queryFn: async () => {
      if (!supabase || !user?.id) return 0;
      const { count } = await (supabase as any)
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("receiver_id", user.id)
        .is("read_at", null);
      return count ?? 0;
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!supabase) return;
    if (!user?.id) return;

    let channel: any;
    try {
      channel = (supabase as any)
        .channel(`unread:${user.id}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "messages" },
          () => queryClient.invalidateQueries({ queryKey: ["unread-count", user.id] })
        )
        .subscribe();
    } catch (e) {
      console.warn("useUnreadCount: realtime subscription failed:", e);
    }

    return () => {
      if (channel) {
        try { (supabase as any).removeChannel(channel); } catch {}
      }
    };
  }, [user?.id, queryClient]);

  return query;
}
