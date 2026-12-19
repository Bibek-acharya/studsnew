"use client";

import MessagingShell from "@/components/messaging/MessagingShell";

export default function ChatPage() {
  // The dashboard header (4rem) and the layout's vertical padding (3rem) are
  // taken off the height so the page itself never scrolls; only the chat panes do.
  return (
    <div className="h-[calc(100dvh-7rem)] min-h-[420px] overflow-hidden rounded-[14px] border border-[#E4E7F2] bg-white">
      <MessagingShell userRole="student" />
    </div>
  );
}
