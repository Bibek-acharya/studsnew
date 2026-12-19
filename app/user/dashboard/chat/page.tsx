"use client";

import MessagingShell from "@/components/messaging/MessagingShell";

export default function ChatPage() {
  return (
    <div className="h-[calc(100vh-4rem)] overflow-hidden p-3 sm:p-4">
      <div className="h-full overflow-hidden rounded-[14px] border border-[#E4E7F2] bg-white">
        <MessagingShell userRole="student" />
      </div>
    </div>
  );
}
