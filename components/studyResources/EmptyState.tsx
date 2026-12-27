import React from "react";
import { ClipboardList, FileQuestion, FileText, ListChecks, Play, RotateCcw, ScrollText, Search, Upload } from "lucide-react";

const ICONS = {
  "video-lectures": Play,
  "study-notes": FileText,
  "past-questions": ScrollText,
  "model-questions": FileQuestion,
  syllabus: ListChecks,
  "mock-tests": ClipboardList,
} as const;

/**
 * "Nothing here", for an empty collection and for filters that match nothing.
 * The action is the way out: clear the filters, or be the first to upload.
 */
export default function EmptyState({
  kind,
  title,
  body,
  action,
}: {
  kind?: string | null;
  title: string;
  body: string;
  action?: { label: string; icon: "clear" | "upload"; onClick: () => void };
}) {
  const Icon = ICONS[kind as keyof typeof ICONS] ?? FileText;
  const ActionIcon = action?.icon === "upload" ? Upload : RotateCcw;
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#ECEEFF]" aria-hidden="true">
        <span className="flex h-9 w-12 items-center justify-center rounded-lg bg-[#2433F5] text-white">
          <Icon size={18} fill={kind === "video-lectures" ? "currentColor" : "none"} />
        </span>
        <span className="absolute bottom-4 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-[#ECEEFF] text-[#0B1035]">
          <Search size={22} strokeWidth={3} />
        </span>
      </div>
      <h2 className="m-0 text-[26px] font-bold leading-tight text-[#0B1035]">{title}</h2>
      <p className="mb-0 mt-3 text-base text-[#5B6178]">{body}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-7 inline-flex h-[52px] items-center gap-3 rounded-[10px] border-0 bg-[#2433F5] px-7 text-base font-bold text-white hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
        >
          <ActionIcon size={18} aria-hidden="true" />
          {action.label}
        </button>
      )}
    </div>
  );
}
