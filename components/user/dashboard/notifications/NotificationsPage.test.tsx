/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { NotificationItem } from "@/features/notifications/types";

const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/user/dashboard",
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: { alt: string }) => <span data-alt={props.alt} />,
}));
jest.mock("@/services/notificationClient", () => ({
  notificationClient: { listNotifications: jest.fn() },
}));
jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: { first_name: "Asha", last_name: "K" } }),
}));
jest.mock("@/services/api", () => ({ getImageUrl: (s: string) => s }));
jest.mock("@/components/coins/CoinBalanceChip", () => ({
  __esModule: true,
  default: () => null,
}));

type Ctx = ReturnType<typeof import("../notifications-context").useStudentNotifications>;
let ctx: Ctx;
jest.mock("../notifications-context", () => ({
  NotificationsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useStudentNotifications: () => ctx,
}));

import NotificationsPage from "./NotificationsPage";
import Sidebar from "../Sidebar";
import DashboardLayout from "../DashboardLayout";
import { notificationClient } from "@/services/notificationClient";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const listMock = notificationClient.listNotifications as jest.Mock;

const note = (id: number, over: Partial<NotificationItem> = {}): NotificationItem => ({
  id,
  event_key: "application.updated",
  category: "application",
  priority: "normal",
  title: `Title ${id}`,
  body: `Body ${id}`,
  link: "",
  read_at: null,
  created_at: new Date().toISOString(),
  data: null,
  ...over,
});

function makeCtx(over: Partial<Ctx> = {}): Ctx {
  return {
    items: [],
    unreadCount: 0,
    loading: false,
    error: null,
    refresh: jest.fn().mockResolvedValue(undefined),
    markRead: jest.fn().mockResolvedValue(undefined),
    markAllRead: jest.fn().mockResolvedValue(undefined),
    setArchived: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn().mockResolvedValue(undefined),
    markUnread: jest.fn().mockResolvedValue(undefined),
    clearAll: jest.fn().mockResolvedValue(undefined),
    loadMore: jest.fn().mockResolvedValue(undefined),
    hasMore: false,
    ...over,
  };
}

let root: Root | null = null;
let container: HTMLElement | null = null;

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function render(ui: React.ReactElement = <NotificationsPage />) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(ui);
  });
  await flush();
  return container;
}

function find(text: string | RegExp, selector = "button", scope: ParentNode = document): HTMLElement {
  const el = Array.from(scope.querySelectorAll<HTMLElement>(selector)).find((n) =>
    typeof text === "string" ? n.textContent?.trim() === text : text.test(n.textContent ?? ""),
  );
  if (!el) throw new Error(`No ${selector} with text ${text}`);
  return el;
}

const row = (id: number) => document.querySelector<HTMLElement>(`li[data-notification-id="${id}"]`);
const rowIds = () =>
  Array.from(document.querySelectorAll<HTMLElement>("li[data-notification-id]")).map((n) =>
    Number(n.dataset.notificationId),
  );
const liveText = () => document.querySelector('[role="status"][aria-live="polite"]')?.textContent ?? "";

async function click(el: HTMLElement, times = 1) {
  await act(async () => {
    for (let i = 0; i < times; i++) {
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    }
  });
  await flush();
}

beforeEach(() => {
  push.mockReset();
  listMock.mockReset();
  ctx = makeCtx();
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  document.body.innerHTML = "";
});

describe("NotificationsPage tabs and rows", () => {
  it("renders real rows with counts and switches to the unread tab", async () => {
    ctx = makeCtx({
      items: [note(1), note(2, { read_at: "2026-12-14T00:00:00Z" }), note(3)],
      unreadCount: 2,
    });
    await render();
    const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tablist"] [role="tab"]'));
    expect(tabs.map((t) => t.textContent)).toEqual(["All (3)", "Unread (2)"]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(rowIds()).toEqual([1, 2, 3]);
    expect(row(1)!.textContent).toContain("Body 1");
    expect(row(1)!.textContent).toContain("Just now");

    await click(tabs[1]);
    expect(rowIds()).toEqual([1, 3]);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
  });

  it("shows the empty inbox and caught-up states", async () => {
    await render();
    expect(document.body.textContent).toContain("No notifications yet");
    act(() => root?.unmount());
    document.body.innerHTML = "";

    ctx = makeCtx({ items: [note(1, { read_at: "2026-12-14T00:00:00Z" })] });
    await render();
    await click(find("Unread (0)"));
    expect(document.body.textContent).toContain("You’re all caught up");
  });

  it("does not claim caught up on the Unread tab while unread items are not loaded yet", async () => {
    ctx = makeCtx({
      items: [note(1, { read_at: "2026-12-14T00:00:00Z" })],
      unreadCount: 3,
      hasMore: true,
    });
    await render();
    await click(find("Unread (3)"));
    expect(document.body.textContent).not.toContain("You’re all caught up");
    expect(document.body.textContent).toContain("No unread notifications loaded yet");
    expect(document.body.textContent).toContain("Load more to see older notifications.");
    await click(find("Load more"));
    expect(ctx.loadMore).toHaveBeenCalledTimes(1);
  });

  it("does not navigate if the page unmounts while the row is being marked read", async () => {
    let resolve!: () => void;
    ctx = makeCtx({
      items: [note(1, { link: "/user/settings" })],
      unreadCount: 1,
      markRead: jest.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    await render();
    await click(row(1)!.querySelector<HTMLElement>("a")!);
    expect(ctx.markRead).toHaveBeenCalledWith(1);
    act(() => root?.unmount());
    root = null;
    await act(async () => resolve());
    await flush();
    expect(push).not.toHaveBeenCalled();
  });

  it("shows a skeleton while loading and a retryable error", async () => {
    ctx = makeCtx({ loading: true });
    await render();
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    act(() => root?.unmount());
    document.body.innerHTML = "";

    ctx = makeCtx({ error: "boom" });
    await render();
    await click(find("Try again"));
    expect(ctx.refresh).toHaveBeenCalledTimes(1);
  });

  it("clicking a row with a known link marks it read then pushes the dashboard route", async () => {
    const order: string[] = [];
    ctx = makeCtx({
      items: [note(1, { link: "/user/settings" })],
      unreadCount: 1,
      markRead: jest.fn(async () => {
        order.push("markRead");
      }),
    });
    push.mockImplementation(() => order.push("push"));
    await render();
    const link = row(1)!.querySelector<HTMLAnchorElement>("a")!;
    expect(link.getAttribute("href")).toBe("/user/dashboard/settings");
    await click(link);
    expect(ctx.markRead).toHaveBeenCalledWith(1);
    expect(push).toHaveBeenCalledWith("/user/dashboard/settings");
    expect(order).toEqual(["markRead", "push"]);
  });

  it("a row whose link has no dashboard route is not a link but can be toggled and removed", async () => {
    ctx = makeCtx({ items: [note(5, { link: "https://evil.example/x" })], unreadCount: 1 });
    await render();
    const r = row(5)!;
    expect(r.querySelector("a")).toBeNull();
    await click(r.querySelector<HTMLElement>("div")!);
    expect(push).not.toHaveBeenCalled();
    await click(find("Mark as read", "button", r));
    expect(ctx.markRead).toHaveBeenCalledWith(5);
    await click(r.querySelector<HTMLElement>('[aria-label="Delete notification"]')!);
    expect(ctx.remove).toHaveBeenCalledWith(5);
    expect(liveText()).toContain("Notification removed");
  });

  it("Mark as unread calls markUnread and announces it", async () => {
    ctx = makeCtx({ items: [note(1, { read_at: "2026-12-14T00:00:00Z" })] });
    await render();
    await click(find("Mark as unread"));
    expect(ctx.markUnread).toHaveBeenCalledWith(1);
    expect(liveText()).toContain("Marked as unread");
  });

  it("archive calls setArchived(id, true)", async () => {
    ctx = makeCtx({ items: [note(1)], unreadCount: 1 });
    await render();
    await click(row(1)!.querySelector<HTMLElement>('[aria-label="Archive notification"]')!);
    expect(ctx.setArchived).toHaveBeenCalledWith(1, true);
  });

  it("a failed action shows an error toast instead of an unhandled rejection", async () => {
    ctx = makeCtx({
      items: [note(1)],
      unreadCount: 1,
      markRead: jest.fn().mockRejectedValue(new Error("nope")),
    });
    await render();
    await click(find("Mark as read"));
    expect(liveText()).toContain("Couldn’t mark the notification as read");
  });
});

describe("NotificationsPage header actions", () => {
  it("Mark all as read calls markAllRead and toasts", async () => {
    ctx = makeCtx({ items: [note(1), note(2)], unreadCount: 2 });
    await render();
    await click(find("Mark all as read"));
    expect(ctx.markAllRead).toHaveBeenCalledTimes(1);
    expect(liveText()).toContain("All notifications marked as read");
  });

  it("double click on an action sends one request", async () => {
    let resolve!: () => void;
    ctx = makeCtx({
      items: [note(1)],
      unreadCount: 1,
      markAllRead: jest.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    await render();
    await click(find("Mark all as read"), 2);
    expect(ctx.markAllRead).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    await flush();

    await click(find("Mark as read"), 2);
    expect(ctx.markRead).toHaveBeenCalledTimes(1);
  });

  it("Clear all asks first: Cancel and Escape do nothing, Confirm clears once and toasts", async () => {
    ctx = makeCtx({ items: [note(1)], unreadCount: 1 });
    await render();
    const opener = find("Clear all");
    await click(opener);
    let dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog).not.toBeNull();
    expect(dialog.textContent).toMatch(/permanently/);
    expect(dialog.textContent).toMatch(/Archived notifications are kept/);
    expect(document.activeElement?.textContent).toBe("Cancel");

    await click(find("Cancel", "button", dialog));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ctx.clearAll).not.toHaveBeenCalled();

    await click(opener);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ctx.clearAll).not.toHaveBeenCalled();

    await click(opener);
    dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    await click(find("Clear all", "button", dialog), 2);
    expect(ctx.clearAll).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(liveText()).toContain("Notifications cleared");
  });

  it("Load more shows only when hasMore and calls loadMore", async () => {
    ctx = makeCtx({ items: [note(1)], unreadCount: 1 });
    await render();
    expect(() => find("Load more")).toThrow();
    act(() => root?.unmount());
    document.body.innerHTML = "";

    ctx = makeCtx({ items: [note(1)], unreadCount: 1, hasMore: true });
    await render();
    await click(find("Load more"), 2);
    expect(ctx.loadMore).toHaveBeenCalledTimes(1);
  });
});

describe("NotificationsPage archived view", () => {
  it("lists archived notifications and unarchives one", async () => {
    listMock.mockResolvedValue({
      data: {
        notifications: [
          { id: 9, title: "Old one", body: "Archived body", created_at: new Date().toISOString(), category: "system" },
          { id: 10, title: "Older", body: "x", created_at: new Date().toISOString(), category: "system" },
        ],
        unread_count: 0,
        meta: { total: 2, page: 1, limit: 50 },
      },
      message: "ok",
    });
    ctx = makeCtx({ items: [note(1)], unreadCount: 1 });
    await render();
    await click(find("Archived"));
    expect(listMock).toHaveBeenCalledWith(1, { archived: true, limit: 50 });
    expect(rowIds()).toEqual([9, 10]);
    expect(row(9)!.querySelector("a")).toBeNull();

    await click(find("Unarchive", "button", row(9)!));
    expect(ctx.setArchived).toHaveBeenCalledWith(9, false);
    expect(rowIds()).toEqual([10]);

    await click(find("Back to notifications"));
    expect(rowIds()).toEqual([1]);
  });

  it("shows its own empty state", async () => {
    listMock.mockResolvedValue({
      data: { notifications: [], unread_count: 0, meta: { total: 0, page: 1, limit: 50 } },
      message: "ok",
    });
    await render();
    await click(find("Archived"));
    expect(document.body.textContent).toContain("No archived notifications");
  });

  it("keeps the row when unarchive fails", async () => {
    listMock.mockResolvedValue({
      data: {
        notifications: [{ id: 9, title: "Old one", created_at: new Date().toISOString() }],
        unread_count: 0,
        meta: { total: 1, page: 1, limit: 50 },
      },
      message: "ok",
    });
    ctx = makeCtx({ setArchived: jest.fn().mockRejectedValue(new Error("x")) });
    await render();
    await click(find("Archived"));
    await click(find("Unarchive"));
    expect(rowIds()).toEqual([9]);
    expect(liveText()).toContain("Couldn’t unarchive");
  });
});

describe("sidebar and bell wiring", () => {
  it("sidebar Notifications item points at the dashboard page", async () => {
    ctx = makeCtx({ unreadCount: 3 });
    await render(<Sidebar sidebarOpen={false} setSidebarOpen={() => {}} onLogoutClick={() => {}} />);
    const link = find(/Notifications/, "a");
    expect(link.getAttribute("href")).toBe("/user/dashboard/notifications");
    expect(link.textContent).toContain("3");
  });

  it("bell 'view all' and rows stay inside the dashboard", async () => {
    ctx = makeCtx({
      items: [note(1, { link: "/user/settings" }), note(2, { link: "/careers" })],
      unreadCount: 2,
    });
    await render(
      <DashboardLayout>
        <div />
      </DashboardLayout>,
    );
    await click(document.querySelector<HTMLElement>('button[title="Notifications"]')!);
    await click(find(/Title 2/, "button"));
    expect(ctx.markRead).toHaveBeenCalledWith(2);
    expect(push).not.toHaveBeenCalled();

    await click(find(/Title 1/, "button"));
    expect(ctx.markRead).toHaveBeenCalledWith(1);
    expect(push).toHaveBeenCalledWith("/user/dashboard/settings");

    await click(document.querySelector<HTMLElement>('button[title="Notifications"]')!);
    await click(find("View all activity"));
    expect(push).toHaveBeenLastCalledWith("/user/dashboard/notifications");
  });
});
