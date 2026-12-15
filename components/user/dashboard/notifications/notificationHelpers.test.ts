import type { NotificationItem } from "@/features/notifications/types";
import {
  ARCHIVED_EMPTY,
  NOTIFICATIONS_HREF,
  emptyState,
  filterByTab,
  iconKeyFor,
  relativeTime,
  tabLabels,
  toneFor,
} from "./notificationHelpers";

const item = (id: number, read: boolean): NotificationItem => ({
  id,
  event_key: "application.submitted",
  category: "application",
  priority: "normal",
  title: `Title ${id}`,
  body: `Body ${id}`,
  link: "",
  read_at: read ? "2026-12-14T10:00:00Z" : null,
  created_at: "2026-12-14T09:00:00Z",
  data: null,
});

describe("notificationHelpers", () => {
  it("exports the dashboard notifications route", () => {
    expect(NOTIFICATIONS_HREF).toBe("/user/dashboard/notifications");
  });

  it("filterByTab keeps everything on All and only unread on Unread, in order", () => {
    const items = [item(1, false), item(2, true), item(3, false)];
    expect(filterByTab(items, "all").map((n) => n.id)).toEqual([1, 2, 3]);
    expect(filterByTab(items, "unread").map((n) => n.id)).toEqual([1, 3]);
  });

  it("tabLabels uses the list length and the server unread count", () => {
    expect(tabLabels([item(1, false), item(2, true)], 7)).toEqual({
      all: "All (2)",
      unread: "Unread (7)",
    });
    expect(tabLabels([], 0)).toEqual({ all: "All (0)", unread: "Unread (0)" });
  });

  it("emptyState: empty inbox, caught up, or nothing", () => {
    expect(emptyState([], "all")).toEqual({
      title: "No notifications yet",
      text: "We’ll let you know about deadlines, replies, results and new study resources for your class.",
    });
    expect(emptyState([], "unread")?.title).toBe("No notifications yet");
    expect(emptyState([item(1, true)], "unread")).toEqual({
      title: "You’re all caught up",
      text: "You’ve read every notification. New ones will show up here.",
    });
    expect(emptyState([item(1, true)], "all")).toBeNull();
    expect(emptyState([item(1, false)], "unread")).toBeNull();
  });

  it("emptyState never claims caught up while unread items exist beyond the loaded page", () => {
    const read = [item(1, true)];
    const notCaughtUp = {
      title: "No unread notifications loaded yet",
      text: "Load more to see older notifications.",
    };
    expect(emptyState(read, "unread", { unreadCount: 3, hasMore: true })).toEqual(notCaughtUp);
    expect(emptyState(read, "unread", { unreadCount: 3, hasMore: false })).toEqual(notCaughtUp);
    expect(emptyState(read, "unread", { unreadCount: 0, hasMore: true })).toEqual(notCaughtUp);
    expect(emptyState(read, "unread", { unreadCount: 0, hasMore: false })?.title).toBe("You’re all caught up");
    expect(emptyState([], "all", { unreadCount: 3, hasMore: true })?.title).toBe("No notifications yet");
  });

  it("archived empty copy", () => {
    expect(ARCHIVED_EMPTY.title).toBe("No archived notifications");
  });

  it("relativeTime formats against a fixed now", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(relativeTime("2026-12-15T11:59:40Z", now)).toBe("Just now");
    expect(relativeTime("2026-12-15T11:55:00Z", now)).toBe("5 min ago");
    expect(relativeTime("2026-12-15T09:00:00Z", now)).toBe("3 h ago");
    expect(relativeTime("2026-12-14T11:00:00Z", now)).toBe("Yesterday");
    expect(relativeTime("2026-12-11T12:00:00Z", now)).toBe("4 days ago");
    expect(relativeTime("not a date", now)).toBe("");
  });

  it("iconKeyFor maps categories, aliases, legacy keys and unknowns", () => {
    expect(iconKeyFor("application")).toBe("application");
    expect(iconKeyFor("messaging")).toBe("messaging");
    expect(iconKeyFor("event")).toBe("counselling");
    expect(iconKeyFor("", "legacy.news")).toBe("content");
    expect(iconKeyFor("nope")).toBe("default");
    expect(iconKeyFor("constructor")).toBe("default");
  });

  it("toneFor returns artifact colours with a default", () => {
    expect(toneFor("application")).toEqual({ fg: "#2563EB", bg: "#EEF3FF" });
    expect(toneFor("whatever")).toEqual(toneFor("default"));
  });
});
