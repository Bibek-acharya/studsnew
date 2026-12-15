import type { NotificationItem } from "@/features/notifications/types";
import { resolveIconKey } from "@/components/notifications/icons";
import { formatWhen } from "../help/supportHelpers";

/** The student inbox inside the dashboard (sidebar entry and bell "view all"). */
export const NOTIFICATIONS_HREF = "/user/dashboard/notifications";

export type NotificationTab = "all" | "unread";

export interface EmptyCopy {
  title: string;
  text: string;
}

const EMPTY_INBOX: EmptyCopy = {
  title: "No notifications yet",
  text: "We’ll let you know about deadlines, replies, results and new study resources for your class.",
};

const CAUGHT_UP: EmptyCopy = {
  title: "You’re all caught up",
  text: "You’ve read every notification. New ones will show up here.",
};

// Unread tab when the server still has unread items we haven't loaded.
const UNREAD_NOT_LOADED: EmptyCopy = {
  title: "No unread notifications loaded yet",
  text: "Load more to see older notifications.",
};

export const ARCHIVED_EMPTY: EmptyCopy = {
  title: "No archived notifications",
  text: "Notifications you archive are kept here. Unarchive one to move it back to your inbox.",
};

export function filterByTab(items: NotificationItem[], tab: NotificationTab): NotificationItem[] {
  return tab === "unread" ? items.filter((n) => !n.read_at) : items;
}

/** "All (n)" counts the loaded inbox; "Unread (n)" uses the server's unread count. */
export function tabLabels(items: NotificationItem[], unreadCount: number): { all: string; unread: string } {
  return { all: `All (${items.length})`, unread: `Unread (${unreadCount})` };
}

/**
 * Copy for an empty list, or null when the current tab has rows to show.
 * "Caught up" is only claimed when the server reports no unread items and
 * there is nothing more to load.
 */
export function emptyState(
  items: NotificationItem[],
  tab: NotificationTab,
  { unreadCount = 0, hasMore = false }: { unreadCount?: number; hasMore?: boolean } = {},
): EmptyCopy | null {
  if (items.length === 0) return EMPTY_INBOX;
  if (filterByTab(items, tab).length > 0) return null;
  return unreadCount > 0 || hasMore ? UNREAD_NOT_LOADED : CAUGHT_UP;
}

/** Same short relative time as Help & Support ("Just now", "5 min ago", "Yesterday"...). */
export function relativeTime(iso: string, now: Date = new Date()): string {
  return formatWhen(iso, now);
}

export function iconKeyFor(category: string, eventKey?: string): string {
  return resolveIconKey(category, eventKey);
}

export interface Tone {
  fg: string;
  bg: string;
}

// Icon tints from the design artifact's notification palette.
const TONES: Record<string, Tone> = {
  application: { fg: "#2563EB", bg: "#EEF3FF" },
  content: { fg: "#2563EB", bg: "#EEF3FF" },
  scholarship: { fg: "#9333EA", bg: "#F4ECFE" },
  community: { fg: "#9333EA", bg: "#F4ECFE" },
  counselling: { fg: "#15803D", bg: "#E7F6EC" },
  messaging: { fg: "#D97706", bg: "#FEF5E7" },
  message: { fg: "#D97706", bg: "#FEF5E7" },
  social: { fg: "#B91C1C", bg: "#FDECEC" },
  moderation: { fg: "#B45309", bg: "#FEF3C7" },
  account: { fg: "#0000F0", bg: "#EEF0FF" },
  system: { fg: "#5B6178", bg: "#F1F2F6" },
  default: { fg: "#5B6178", bg: "#F1F2F6" },
};

export function toneFor(key: string): Tone {
  return Object.prototype.hasOwnProperty.call(TONES, key) ? TONES[key] : TONES.default;
}
