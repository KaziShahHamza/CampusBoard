/**
 * Live Chat Page Route (/chat) for CampusBoard.
 *
 * Renders the full-height split Socket.IO Live Chat workspace.
 */

import type { Metadata } from "next";
import { LiveChatView } from "@/components/chat/LiveChatView";

// Page metadata for /chat
export const metadata: Metadata = {
  title: "Live Chat — CampusBoard",
  description: "Real-time campus student chat across #general, #academics, #campus-life, and #help.",
};

// Server Component entry for /chat
export default function ChatPage() {
  return <LiveChatView />;
}
