"use client";

import React, { useState } from "react";
import { Conversation } from "@/services/message.api";
import ConversationItem from "./ConversationItem";

interface ConversationListProps {
  userRole: "student" | "institution";
  selectedId: number | null;
  onSelect: (conversation: Conversation) => void;
  conversations: Conversation[];
}

export default function ConversationList({ userRole, selectedId, onSelect, conversations }: ConversationListProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const totalUnread = conversations.filter((c) => c.unread_count > 0).length;
  const q = search.trim().toLowerCase();
  const visible = conversations.filter((c) => {
    if (filter === "unread" && c.unread_count === 0) return false;
    const name = (userRole === "student" ? c.institution_name : c.student_name) || "";
    return !q || name.toLowerCase().includes(q) || (c.last_message_preview || "").toLowerCase().includes(q);
  });

  const emptyTitle = q
    ? `No conversations match “${search.trim()}”`
    : filter === "unread"
      ? "You’re all caught up"
      : "No messages yet";
  const emptyText = q
    ? "Try a college name or a word from the message."
    : filter === "unread"
      ? "Unread conversations show up here."
      : userRole === "student"
        ? "Message a college from its page or your applications to start a conversation."
        : "Students who message your institution will appear here.";

  return (
    <aside className="flex w-full flex-shrink-0 flex-col border-r border-[#E4E7F2] bg-white md:w-80 lg:w-[340px]">
      <div className="flex flex-col gap-3 px-[18px] pb-3 pt-[18px]">
        <h1 className="text-xl font-bold text-slate-900">Inbox</h1>
        <div className="flex h-[42px] items-center gap-2 rounded-[10px] border border-[#E4E7F2] bg-[#F6F7FB] px-3 text-slate-400 focus-within:border-brand-blue">
          <i className="fa-solid fa-magnifying-glass text-sm" aria-hidden="true"></i>
          <input
            type="search"
            aria-label="Search messages"
            placeholder="Search messages"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
        </div>
        <div role="tablist" aria-label="Filter conversations" className="flex gap-1.5">
          {(["all", "unread"] as const).map((f) => {
            const on = filter === f;
            const label = f === "all" ? "All" : totalUnread ? `Unread · ${totalUnread}` : "Unread";
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(f)}
                className={`h-8 rounded-full border px-3 text-[13px] font-semibold transition-colors ${
                  on ? "border-[#0B1035] bg-[#0B1035] text-white" : "border-[#E4E7F2] bg-white text-[#2E3450] hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div role="list" className="no-scrollbar flex-1 overflow-y-auto border-t border-slate-100">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
              <i className="fa-regular fa-comment text-xl" aria-hidden="true"></i>
            </span>
            <span className="text-[15px] font-bold text-slate-900">{emptyTitle}</span>
            <span className="text-[13px] leading-relaxed text-slate-500">{emptyText}</span>
          </div>
        ) : (
          visible.map((c) => (
            <ConversationItem
              key={c.id}
              conversation={c}
              isSelected={c.id === selectedId}
              onClick={() => onSelect(c)}
              userRole={userRole}
            />
          ))
        )}
      </div>
    </aside>
  );
}
