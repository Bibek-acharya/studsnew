"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Archive } from "lucide-react";
import { Toast } from "@/components/ui/Toast";
import type { NotificationItem } from "@/features/notifications/types";
import { resolveStudentRoute } from "@/features/notifications/routes";
import { useStudentNotifications } from "../notifications-context";
import RetryError from "../help/RetryError";
import { btnGhost, btnLink, card } from "../help/helpStyles";
import NotificationRow from "./NotificationRow";
import ClearAllDialog from "./ClearAllDialog";
import ArchivedView from "./ArchivedView";
import { EmptyPanel, RowsSkeleton } from "./NotificationStates";
import { emptyState, filterByTab, tabLabels, type NotificationTab } from "./notificationHelpers";

const TABS: NotificationTab[] = ["all", "unread"];

type ToastState = { message: string; type: "success" | "error" };
type RunResult = "ok" | "failed" | "skipped";

export default function NotificationsPage() {
  const router = useRouter();
  const {
    items,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markUnread,
    markAllRead,
    remove,
    clearAll,
    loadMore,
    hasMore,
    setArchived,
  } = useStudentNotifications();

  const [tab, setTab] = useState<NotificationTab>("all");
  const [view, setView] = useState<"inbox" | "archived">("inbox");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>({ message: "", type: "success" });
  const [announcement, setAnnouncement] = useState("");
  const [now] = useState(() => new Date());

  // Synchronous per-action guard (a double click sends one request); `busy`
  // mirrors it into state so the buttons can show as disabled.
  const inFlight = useRef<Set<string>>(new Set());
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const mounted = useRef(true);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const archivedLinkRef = useRef<HTMLButtonElement>(null);
  const viewChanged = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    // Returning from the archived view puts focus back on its link.
    if (viewChanged.current && view === "inbox") archivedLinkRef.current?.focus();
    viewChanged.current = true;
  }, [view]);

  const showToast = useCallback((message: string, type: ToastState["type"] = "success") => {
    if (!mounted.current) return;
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  }, []);

  const announce = useCallback((message: string) => {
    if (mounted.current) setAnnouncement(message);
  }, []);

  const run = useCallback(
    async (
      key: string,
      action: () => Promise<unknown>,
      msgs: { toast?: string; announce?: string; failure: string },
    ): Promise<RunResult> => {
      if (inFlight.current.has(key)) return "skipped";
      inFlight.current.add(key);
      setBusy(new Set(inFlight.current));
      try {
        await action();
        if (msgs.toast) showToast(msgs.toast);
        if (msgs.announce) announce(msgs.announce);
        return "ok";
      } catch {
        showToast(msgs.failure, "error");
        return "failed";
      } finally {
        inFlight.current.delete(key);
        if (mounted.current) setBusy(new Set(inFlight.current));
      }
    },
    [showToast, announce],
  );

  const isBusy = useCallback((key: string) => busy.has(key), [busy]);

  const open = (item: NotificationItem, route: string, e: MouseEvent<HTMLAnchorElement>) => {
    const unread = !item.read_at;
    // Let the browser handle new-tab/window clicks; still mark it read.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      if (unread) markRead(item.id).catch(() => {});
      return;
    }
    e.preventDefault();
    const key = `open:${item.id}`;
    if (inFlight.current.has(key)) return;
    inFlight.current.add(key);
    (async () => {
      try {
        if (unread) await markRead(item.id);
      } catch {
        // Opening still goes ahead; the row stays unread.
      } finally {
        inFlight.current.delete(key);
      }
      if (mounted.current) router.push(route);
    })();
  };

  const toggleRead = (item: NotificationItem) => {
    const unread = !item.read_at;
    void run(`read:${item.id}`, () => (unread ? markRead(item.id) : markUnread(item.id)), {
      announce: unread ? "Marked as read" : "Marked as unread",
      failure: unread
        ? "Couldn’t mark the notification as read. Please try again."
        : "Couldn’t mark the notification as unread. Please try again.",
    });
  };

  const archive = (item: NotificationItem) => {
    void run(`archive:${item.id}`, () => setArchived(item.id, true), {
      toast: "Notification archived",
      failure: "Couldn’t archive the notification. Please try again.",
    });
  };

  const removeOne = (item: NotificationItem) => {
    void run(`remove:${item.id}`, () => remove(item.id), {
      toast: "Notification removed",
      failure: "Couldn’t remove the notification. Please try again.",
    });
  };

  const unarchive = async (item: NotificationItem) =>
    (await run(`unarchive:${item.id}`, () => setArchived(item.id, false), {
      toast: "Notification moved back to your inbox",
      failure: "Couldn’t unarchive the notification. Please try again.",
    })) === "ok";

  const markAll = () => {
    void run("markAll", () => markAllRead(), {
      toast: "All notifications marked as read",
      failure: "Couldn’t mark all as read. Please try again.",
    });
  };

  const confirmClear = async () => {
    const result = await run("clearAll", () => clearAll(), {
      toast: "Notifications cleared",
      failure: "Couldn’t clear your notifications. Please try again.",
    });
    if (result !== "skipped" && mounted.current) setConfirmOpen(false);
  };

  const more = () => {
    void run("loadMore", () => loadMore(), {
      announce: "More notifications loaded",
      failure: "Couldn’t load more notifications. Please try again.",
    });
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next: NotificationTab = tab === "all" ? "unread" : "all";
    setTab(next);
    tabRefs.current[TABS.indexOf(next)]?.focus();
  };

  const labels = tabLabels(items, unreadCount);
  const shown = filterByTab(items, tab);
  const empty = emptyState(items, tab, { unreadCount, hasMore });
  const initialLoad = loading && items.length === 0;

  return (
    <div className="text-[#0B1035]">
      <div className="mb-6 flex flex-col justify-between sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-500 sm:mt-0">
          <span>Dashboard</span>
          <span>-</span>
          <span className="font-medium text-gray-800">Notifications</span>
        </div>
      </div>

      {view === "archived" ? (
        <ArchivedView now={now} onBack={() => setView("inbox")} onUnarchive={unarchive} isBusy={isBusy} />
      ) : (
        <div className="flex flex-col gap-[22px]">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Filter notifications"
              className="inline-flex flex-wrap gap-1 self-start rounded-xl bg-[#EEF0F6] p-[5px]"
            >
              {TABS.map((key, i) => {
                const on = tab === key;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`notif-tab-${key}`}
                    aria-selected={on}
                    aria-controls="notif-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(key)}
                    onKeyDown={onTabKey}
                    className={`h-10 rounded-[9px] px-[18px] text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] ${
                      on ? "bg-white text-[#0000F0] shadow-[0_1px_3px_rgba(11,16,53,0.1)]" : "text-[#5B6178]"
                    }`}
                  >
                    {labels[key]}
                  </button>
                );
              })}
            </div>
            <span className="hidden flex-1 sm:block" />
            <div className="flex flex-wrap items-center gap-3">
              <button
                ref={archivedLinkRef}
                type="button"
                onClick={() => setView("archived")}
                className={`${btnLink} inline-flex items-center gap-1.5 px-1`}
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                Archived
              </button>
              <button
                type="button"
                onClick={markAll}
                disabled={unreadCount === 0 || busy.has("markAll")}
                className={btnGhost}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m4 12 5 5L20 6M10 17l1 1L22 7" />
                </svg>
                Mark all as read
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={items.length === 0 || busy.has("clearAll")}
                className={`${btnGhost} text-[#B91C1C]`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                </svg>
                Clear all
              </button>
            </div>
          </div>

          {error && items.length > 0 && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FAD4D4] bg-[#FDECEC] px-4 py-3 text-sm text-[#B91C1C]"
            >
              <span>We couldn’t refresh your notifications.</span>
              <button type="button" onClick={() => void refresh()} className={`${btnGhost} h-9`}>
                Try again
              </button>
            </div>
          )}

          <section
            id="notif-panel"
            role="tabpanel"
            aria-labelledby={`notif-tab-${tab}`}
            className={`${card} overflow-hidden`}
          >
            {initialLoad ? (
              <RowsSkeleton />
            ) : error && items.length === 0 ? (
              <RetryError message="We couldn’t load your notifications." onRetry={() => void refresh()} />
            ) : empty ? (
              <EmptyPanel copy={empty} />
            ) : (
              <ul className="m-0 list-none p-0">
                {shown.map((item) => {
                  const id = item.id;
                  return (
                    <NotificationRow
                      key={id}
                      item={item}
                      now={now}
                      route={resolveStudentRoute(item.link, item.data)}
                      busy={
                        busy.has(`read:${id}`) || busy.has(`archive:${id}`) || busy.has(`remove:${id}`)
                      }
                      onOpen={open}
                      onToggleRead={toggleRead}
                      onArchive={archive}
                      onRemove={removeOne}
                    />
                  );
                })}
              </ul>
            )}
          </section>

          {hasMore && !initialLoad && (
            <button
              type="button"
              onClick={more}
              disabled={busy.has("loadMore")}
              className={`${btnGhost} self-center`}
            >
              {busy.has("loadMore") ? "Loading…" : "Load more"}
            </button>
          )}
        </div>
      )}

      {confirmOpen && (
        <ClearAllDialog
          pending={busy.has("clearAll")}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void confirmClear()}
        />
      )}

      <div role="status" aria-live="polite">
        <span className="sr-only">{announcement}</span>
        <Toast message={toast.message} type={toast.type} />
      </div>
    </div>
  );
}
