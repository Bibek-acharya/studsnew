import type { PostType } from "@/services/myPostsApi";

export const MAX_TITLE = 120;
export const MIN_PUBLISH_TITLE = 5;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

export const TYPE_STYLES: Record<PostType, string> = {
  Discussion: "bg-[#EEF3FF] text-[#2563EB]",
  Question: "bg-[#F4ECFE] text-[#9333EA]",
  Tip: "bg-[#E7F6EC] text-[#15803D]",
  Resource: "bg-[#FEF3C7] text-[#B45309]",
};

export const card = "rounded-[14px] border border-[#E4E7F2] bg-white";
export const btnPrimary =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#0000F0] px-[18px] text-sm font-semibold text-white transition-colors hover:bg-[#0000C8] disabled:cursor-not-allowed disabled:opacity-45";
export const btnOutline =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#CDD2E4] bg-white px-[18px] text-sm font-semibold text-[#0B1035] transition-colors hover:bg-[#F6F7FB] disabled:cursor-not-allowed disabled:opacity-45";
export const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-[10px] text-[#5B6178] transition-colors hover:bg-[#F1F2F8] disabled:opacity-45";
export const field =
  "w-full rounded-[10px] border border-[#CDD2E4] bg-white px-3.5 text-[15px] text-[#0B1035] outline-none focus:border-[#0000F0]";

export function parseTags(raw: string): string[] {
  const tags = raw
    .split(/[,#\s]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set(tags));
}

export function tagError(tags: string[]): string {
  if (tags.length > MAX_TAGS) return "Up to 5 tags.";
  if (tags.some((t) => Array.from(t).length > MAX_TAG_LENGTH)) return "A tag can be up to 30 characters.";
  return "";
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** A post's image field holds one URL or a JSON array of them. */
export function mediaUrl(value: string): string {
  if (!value) return "";
  let first = value;
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) first = typeof parsed[0] === "string" ? parsed[0] : "";
  } catch {
    // not JSON: a single URL
  }
  if (!first || first.startsWith("http") || first.startsWith("blob:")) return first;
  return `${API_BASE}${first}`;
}

export function when(iso: string, now = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const mins = Math.floor((now - then) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
