/**
 * Socket.IO Live Chat Hook for CampusBoard (/chat).
 *
 * Authenticates the Socket.IO connection with the current Supabase JWT, loads
 * the channel's last 100 persisted messages via REST, manages room join/leave,
 * presence counts, typing indicators, and moderated real-time messaging.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { fetchChannelMessages } from "@/lib/api-events-chat";
import { getSocketBaseUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { ChatMessageItem } from "@/types/api";

// Maximum messages kept in client memory matching server 100-message retention
const MAX_LOCAL_MESSAGES = 100;

// Typing peer metadata tracked per active channel
interface TypingPeer {
  userId: string;
  fullName: string;
}

// Manage Socket.IO connection, history hydration, presence, and typing for a channel
export function useCampusChat(channelSlug: string) {
  const socketRef = useRef<Socket | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  // Live chat state for the active channel
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [typingPeers, setTypingPeers] = useState<TypingPeer[]>([]);
  const [moderationError, setModerationError] = useState<string | null>(null);

  // Load up to 100 persisted messages whenever the selected channel changes
  useEffect(() => {
    let active = true;
    setIsLoadingHistory(true);
    setModerationError(null);
    setTypingPeers([]);

    fetchChannelMessages(channelSlug, null, MAX_LOCAL_MESSAGES)
      .then((page) => {
        if (active) setMessages(page.items);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [channelSlug]);

  // Establish authenticated Socket.IO connection once on mount
  useEffect(() => {
    let disposed = false;

    async function connectSocket() {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (disposed || !session?.access_token) return;

      const socket = io(getSocketBaseUrl(), {
        path: "/socket.io",
        auth: { token: session.access_token },
        transports: ["websocket", "polling"],
      });
      socketRef.current = socket;

      socket.on("connect", () => setIsConnected(true));
      socket.on("disconnect", () => setIsConnected(false));

      socket.on("moderation_error", (payload: { reason?: string }) => {
        setModerationError(payload.reason || "Message blocked by community moderation.");
      });
    }

    connectSocket();

    return () => {
      disposed = true;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  // Join/leave channel room and subscribe to channel-scoped Socket.IO events
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !isConnected) return;

    const handleNewMessage = (msg: ChatMessageItem) => {
      if (msg.channel_slug !== channelSlug) return;
      setMessages((prev) => {
        if (prev.some((existing) => existing.id === msg.id)) return prev;
        const next = [...prev, msg];
        return next.length > MAX_LOCAL_MESSAGES ? next.slice(-MAX_LOCAL_MESSAGES) : next;
      });
    };

    const handlePresence = (payload: { channel_slug: string; online_count: number }) => {
      if (payload.channel_slug === channelSlug) {
        setOnlineCount(payload.online_count);
      }
    };

    const handleTyping = (payload: {
      channel_slug: string;
      user_id: string;
      full_name: string;
    }) => {
      if (payload.channel_slug !== channelSlug) return;
      setTypingPeers((prev) =>
        prev.some((peer) => peer.userId === payload.user_id)
          ? prev
          : [...prev, { userId: payload.user_id, fullName: payload.full_name }]
      );
    };

    const handleStopTyping = (payload: { channel_slug: string; user_id: string }) => {
      if (payload.channel_slug !== channelSlug) return;
      setTypingPeers((prev) => prev.filter((peer) => peer.userId !== payload.user_id));
    };

    socket.on("new_message", handleNewMessage);
    socket.on("presence_update", handlePresence);
    socket.on("user_typing", handleTyping);
    socket.on("user_stopped_typing", handleStopTyping);

    socket.emit("join_channel", { channel_slug: channelSlug });

    return () => {
      socket.emit("leave_channel", { channel_slug: channelSlug });
      socket.off("new_message", handleNewMessage);
      socket.off("presence_update", handlePresence);
      socket.off("user_typing", handleTyping);
      socket.off("user_stopped_typing", handleStopTyping);
    };
  }, [channelSlug, isConnected]);

  // Emit typing_start and auto-clear with typing_stop after 2.5s of inactivity
  const notifyTyping = useCallback(() => {
    const socket = socketRef.current;
    if (!socket || !isConnected) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing_start", { channel_slug: channelSlug });
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing_stop", { channel_slug: channelSlug });
    }, 2500);
  }, [channelSlug, isConnected]);

  // Send a moderated chat message over Socket.IO
  const sendMessage = useCallback(
    (content: string) => {
      const socket = socketRef.current;
      if (!socket || !isConnected) return;
      setModerationError(null);
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socket.emit("typing_stop", { channel_slug: channelSlug });
      }
      socket.emit("send_message", { channel_slug: channelSlug, content });
    },
    [channelSlug, isConnected]
  );

  return {
    messages,
    isLoadingHistory,
    isConnected,
    onlineCount,
    typingPeers,
    moderationError,
    clearModerationError: () => setModerationError(null),
    notifyTyping,
    sendMessage,
  };
}
