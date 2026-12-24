"use client";

import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React from "react";
import { Conversation } from "@/services/message.api";
import { getImageUrl } from "@/services/api";
import { listTime } from "./messagingFormat";

interface ConversationItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick: () => void;
  userRole: "student" | "institution";
}

export default function ConversationItem({ conversation, isSelected, onClick, userRole }: ConversationItemProps) {
  const name = (userRole === "student" ? conversation.institution_name : conversation.student_name) || "Unknown";
  const initials = name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const avatar = userRole === "student" ? conversation.institution_logo : conversation.student_image;
  const time = listTime(conversation.last_message_at ? new Date(conversation.last_message_at) : null);
  const unread = conversation.unread_count > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isSelected ? "true" : undefined}
      className={`flex w-full items-start gap-3 border-b border-l-[3px] border-b-slate-100 px-4 py-3.5 text-left transition-colors ${
        isSelected ? "border-l-brand-blue bg-[#F3F4FF]" : "border-l-transparent hover:bg-slate-50"
      }`}
    >
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EEF3FF] text-sm font-bold text-blue-600">
        {avatar ? <img src={getImageUrl(avatar)} alt="" className="h-full w-full object-cover" /> : initials}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-[15px] text-slate-900 ${unread ? "font-bold" : "font-semibold"}`}>{name}{userRole !== "student" && <VerifiedBadge userId={conversation.student_id} />}</span>
          <span className="flex-shrink-0 text-xs text-slate-400">{time}</span>
        </span>
        <span className="text-xs text-slate-500">{userRole === "student" ? "College" : "Student"}</span>
        <span className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-[13px] ${unread ? "font-semibold text-slate-800" : "text-slate-600"}`}>
            {conversation.last_message_preview || "No messages yet"}
          </span>
          {unread && (
            <span className="inline-flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue px-1.5 text-[11px] font-bold text-white">
              {conversation.unread_count}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
