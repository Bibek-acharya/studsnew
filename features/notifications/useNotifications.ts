"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { notificationClient } from "../../services/notificationClient";
import type { ApiRequestOptions } from "../../services/api";
import {
  toNotificationItem,
  type NotificationItem,
  type RawNotificationItem,
} from "./types";

const POLL_INTERVAL_MS = 60_000;

export interface UseNotificationsOptions {
  page?: number;
  limit?: number;
  category?: string;
  archived?: boolean;
  // False while logged out (e.g. the guest navbar): skip the fetch and the
  // poll so public pages never 401 against the inbox endpoints.
  enabled?: boolean;
  // Explicit token for role sessions (e.g. superadmin_token): sent verbatim
  // so a stale default `token` key can never shadow it into a 401.
  authToken?: string;
  // Skip the global user-session auth-expired nuke; implied when the caller
  // takes ownership via onUnauthorized.
  suppressAuthExpired?: boolean;
  // Called on 401 so role surfaces can redirect to their own login page
  // instead of the landing page.
  onUnauthorized?: () => void;
}

// One hook instance per mounted provider; the unread badge and the bell read
// the same state. Polling: 60s unread-count only — full list refreshes on
// visibility change (P3 realtime swaps this to subscribe mode later).
export function useNotifications(options: UseNotificationsOptions = {}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);
  const itemsRef = useRef<NotificationItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const unreadRef = useRef(0);
  useEffect(() => {
    unreadRef.current = unreadCount;
  }, [unreadCount]);
  const totalRef = useRef(0);
  useEffect(() => {
    totalRef.current = total;
  }, [total]);
  const pageRef = useRef(1);
  const needsRealignRef = useRef(false);
  const loadingMoreRef = useRef<Promise<void> | null>(null);
  const unreadInFlight = useRef<Set<number>>(new Set());
  const clearAllRef = useRef<Promise<void> | null>(null);

  // Auth overrides for every inbox call: explicit role token verbatim, and
  // the global user-session nuke suppressed once the caller owns 401s.
  const reqOpts = useCallback((): ApiRequestOptions | undefined => {
    const { authToken, suppressAuthExpired, onUnauthorized } = optionsRef.current;
    const opts: ApiRequestOptions = {};
    if (authToken) opts.authToken = authToken;
    if (suppressAuthExpired || onUnauthorized) opts.suppressAuthExpired = true;
    return Object.keys(opts).length > 0 ? opts : undefined;
  }, []);

  const noteAuthError = useCallback((e: unknown) => {
    if ((e as { status?: number })?.status === 401) {
      optionsRef.current.onUnauthorized?.();
    }
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [inbox, count] = await Promise.all([
        notificationClient.listNotifications(optionsRef.current.page ?? 1, {
          limit: optionsRef.current.limit,
          category: optionsRef.current.category,
          archived: optionsRef.current.archived,
        }, reqOpts()),
        notificationClient.fetchUnreadCount(reqOpts()),
      ]);
      pageRef.current = optionsRef.current.page ?? 1;
      needsRealignRef.current = false;
      setItems(inbox.data.notifications.map(toNotificationItem));
      setTotal(inbox.data.meta?.total ?? inbox.data.notifications.length);
      setUnreadCount(count.data.unread_count);
    } catch (e) {
      noteAuthError(e);
      setError(e instanceof Error ? e.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [reqOpts, noteAuthError]);

  useEffect(() => {
    if ((optionsRef.current.enabled ?? true) === false) {
      setLoading(false);
      return;
    }
    // Mount-time fetch is the whole point of this polling hook.
    void refresh();
    const poll = setInterval(() => {
      notificationClient
        .fetchUnreadCount(reqOpts())
        .then((count) => setUnreadCount(count.data.unread_count))
        .catch((e: unknown) => {
          noteAuthError(e);
        });
    }, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, reqOpts, noteAuthError]);

  const markRead = useCallback(async (id: number) => {
    try {
      await notificationClient.markRead(id, reqOpts());
    } catch (e) {
      noteAuthError(e);
      throw e;
    }
    const wasUnread = itemsRef.current.some((n) => n.id === id && !n.read_at);
    setItems((prev) =>
      prev.map((n) =>
        n.id === id && !n.read_at
          ? { ...n, read_at: new Date().toISOString() }
          : n,
      ),
    );
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
  }, [reqOpts, noteAuthError]);

  const markAllRead = useCallback(async () => {
    try {
      await notificationClient.markAllRead(reqOpts());
    } catch (e) {
      noteAuthError(e);
      throw e;
    }
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((n) => (n.read_at ? n : { ...n, read_at: now })),
    );
    setUnreadCount(0);
  }, [reqOpts, noteAuthError]);

  const setArchived = useCallback(
    async (id: number, archived: boolean) => {
      try {
        await notificationClient.setArchived(id, archived, reqOpts());
      } catch (e) {
        noteAuthError(e);
        throw e;
      }
      await refresh();
    },
    [refresh, reqOpts, noteAuthError],
  );

  const remove = useCallback(async (id: number) => {
    try {
      await notificationClient.remove(id, reqOpts());
    } catch (e) {
      noteAuthError(e);
      throw e;
    }
    const existing = itemsRef.current.find((n) => n.id === id);
    setItems((prev) => prev.filter((n) => n.id !== id));
    if (existing && !existing.read_at) setUnreadCount((c) => Math.max(0, c - 1));
    if (existing) {
      setTotal((t) => Math.max(0, t - 1));
      // Later items shift one slot earlier in server pages; the next
      // loadMore must re-fetch the loaded range instead of appending.
      needsRealignRef.current = true;
    }
  }, [reqOpts, noteAuthError]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return loadingMoreRef.current;
    const run = (async () => {
      const next = pageRef.current + 1;
      const realign = needsRealignRef.current;
      const first = realign ? optionsRef.current.page ?? 1 : next;
      try {
        const fetched: RawNotificationItem[] = [];
        let lastTotal = 0;
        let lastCount = 0;
        for (let p = first; p <= next; p++) {
          const inbox = await notificationClient.listNotifications(p, {
            limit: optionsRef.current.limit,
            category: optionsRef.current.category,
            archived: optionsRef.current.archived,
          }, reqOpts());
          fetched.push(...inbox.data.notifications);
          lastTotal = inbox.data.meta?.total ?? 0;
          lastCount = inbox.data.notifications.length;
        }
        const incoming = fetched.map(toNotificationItem);
        const base = realign ? [] : itemsRef.current;
        const seen = new Set(base.map((n) => n.id));
        const added = incoming.filter((n) => {
          if (seen.has(n.id)) return false;
          seen.add(n.id);
          return true;
        });
        const merged = [...base, ...added];
        pageRef.current = next;
        needsRealignRef.current = false;
        setItems((prev) => {
          if (realign) return merged;
          const have = new Set(prev.map((n) => n.id));
          return [...prev, ...added.filter((n) => !have.has(n.id))];
        });
        // An empty/duplicate-only page means the server has nothing more
        // for us: pin total to what we hold so hasMore turns false.
        const exhausted = realign ? lastCount === 0 : added.length === 0;
        setTotal(exhausted ? merged.length : lastTotal);
      } catch (e) {
        noteAuthError(e);
        throw e;
      }
    })();
    loadingMoreRef.current = run;
    try {
      await run;
    } finally {
      loadingMoreRef.current = null;
    }
  }, [reqOpts, noteAuthError]);

  const markUnread = useCallback(async (id: number) => {
    if (unreadInFlight.current.has(id)) return;
    unreadInFlight.current.add(id);
    const prevReadAt =
      itemsRef.current.find((n) => n.id === id)?.read_at ?? null;
    const wasRead = !!prevReadAt;
    // Mirror the optimistic flip into the ref synchronously so the failure
    // path sees it even if the request rejects before React re-renders.
    itemsRef.current = itemsRef.current.map((n) =>
      n.id === id && n.read_at ? { ...n, read_at: null } : n,
    );
    setItems((prev) =>
      prev.map((n) => (n.id === id && n.read_at ? { ...n, read_at: null } : n)),
    );
    if (wasRead) setUnreadCount((c) => c + 1);
    try {
      await notificationClient.markUnread(id, reqOpts());
    } catch (e) {
      // Roll back only this item: other mutations/refreshes that landed
      // while we were pending must survive.
      // Decide on the CURRENT list: only undo (and only then decrement) if
      // the item is still held and still unread. If it was removed, read
      // again, or the list was refreshed, those paths already settled the count.
      if (
        wasRead &&
        itemsRef.current.some((n) => n.id === id && n.read_at === null)
      ) {
        itemsRef.current = itemsRef.current.map((n) =>
          n.id === id && n.read_at === null ? { ...n, read_at: prevReadAt } : n,
        );
        setItems((prev) =>
          prev.map((n) =>
            n.id === id && n.read_at === null ? { ...n, read_at: prevReadAt } : n,
          ),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      noteAuthError(e);
      throw e;
    } finally {
      unreadInFlight.current.delete(id);
    }
  }, [reqOpts, noteAuthError]);

  const clearAll = useCallback((): Promise<void> => {
    if (clearAllRef.current) return clearAllRef.current;
    const prevItems = itemsRef.current;
    const prevCount = unreadRef.current;
    const prevTotal = totalRef.current;
    setItems([]);
    setUnreadCount(0);
    setTotal(0);
    const run = (async () => {
      try {
        await notificationClient.clearAll(reqOpts());
      } catch (e) {
        if (itemsRef.current.length === 0) {
          // Nothing newer landed: restore the snapshot exactly.
          setItems(prevItems);
          setUnreadCount(prevCount);
          setTotal(prevTotal);
        } else {
          // A refresh/poll repopulated the list meanwhile: keep that newer
          // data and resync counts from the server instead of a stale snapshot.
          void refresh();
        }
        noteAuthError(e);
        throw e;
      } finally {
        clearAllRef.current = null;
      }
    })();
    clearAllRef.current = run;
    return run;
  }, [reqOpts, noteAuthError, refresh]);

  return {
    hasMore: items.length < total,
    markUnread,
    clearAll,
    loadMore,
    items,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markAllRead,
    setArchived,
    remove,
  };
}
