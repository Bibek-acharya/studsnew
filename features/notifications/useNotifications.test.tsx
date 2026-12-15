/**
 * @jest-environment jsdom
 */
import React, { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";

jest.mock("../../services/notificationClient", () => ({
  notificationClient: {
    listNotifications: jest.fn(),
    fetchUnreadCount: jest.fn(),
    markRead: jest.fn(),
    markAllRead: jest.fn(),
    setArchived: jest.fn(),
    remove: jest.fn(),
    markUnread: jest.fn(),
    clearAll: jest.fn(),
  },
}));

import { notificationClient } from "../../services/notificationClient";
import { useNotifications } from "./useNotifications";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const c = notificationClient as unknown as Record<string, jest.Mock>;

const raw = (id: number, read = false) => ({
  id,
  title: `n${id}`,
  created_at: "2026-12-15T00:00:00Z",
  read_at: read ? "2026-12-15T01:00:00Z" : null,
});
const page = (ids: number[], total: number, readIds: number[] = []) => ({
  data: {
    notifications: ids.map((i) => raw(i, readIds.includes(i))),
    unread_count: 0,
    meta: { total, page: 1, limit: 2 },
  },
  message: "ok",
});
const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

type Hook = ReturnType<typeof useNotifications>;
let latest: Hook;
let root: Root;

function Probe() {
  const state = useNotifications({ limit: 2 });
  useEffect(() => {
    latest = state;
  });
  return null;
}

async function mount() {
  const el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  await act(async () => {
    root.render(<Probe />);
  });
}

beforeEach(() => {
  Object.values(c).forEach((m) => m.mockReset());
  c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 1 } });
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
});

describe("useNotifications extensions", () => {
  test("markUnread flips read_at and increments count once", async () => {
    c.listNotifications.mockResolvedValue(page([1, 2], 2, [1]));
    c.markUnread.mockResolvedValue(undefined);
    await mount();
    await act(async () => {
      await latest.markUnread(1);
    });
    expect(latest.items.find((n) => n.id === 1)?.read_at).toBeNull();
    expect(latest.unreadCount).toBe(2);
  });

  test("markUnread of an already unread item keeps the count", async () => {
    c.listNotifications.mockResolvedValue(page([1, 2], 2));
    c.markUnread.mockResolvedValue(undefined);
    await mount();
    await act(async () => {
      await latest.markUnread(2);
    });
    expect(latest.unreadCount).toBe(1);
  });

  test("markUnread failure rolls back", async () => {
    c.listNotifications.mockResolvedValue(page([1, 2], 2, [1]));
    c.markUnread.mockRejectedValue(new Error("boom"));
    await mount();
    await act(async () => {
      await expect(latest.markUnread(1)).rejects.toThrow("boom");
    });
    expect(latest.items.find((n) => n.id === 1)?.read_at).not.toBeNull();
    expect(latest.unreadCount).toBe(1);
  });

  test("double markUnread while pending sends one request", async () => {
    c.listNotifications.mockResolvedValue(page([1], 1, [1]));
    const d = deferred<void>();
    c.markUnread.mockReturnValue(d.promise);
    await mount();
    let p1!: Promise<void>;
    let p2!: Promise<void>;
    await act(async () => {
      p1 = latest.markUnread(1);
      p2 = latest.markUnread(1);
    });
    expect(c.markUnread).toHaveBeenCalledTimes(1);
    await act(async () => {
      d.resolve();
      await Promise.all([p1, p2]);
    });
    expect(latest.unreadCount).toBe(2);
  });

  test("clearAll empties items, zeroes count; refresh afterwards reloads", async () => {
    c.listNotifications.mockResolvedValue(page([1, 2], 2));
    c.clearAll.mockResolvedValue({ data: { updated: 2 } });
    await mount();
    await act(async () => {
      await latest.clearAll();
    });
    expect(latest.items).toEqual([]);
    expect(latest.unreadCount).toBe(0);
    expect(latest.hasMore).toBe(false);
    c.listNotifications.mockResolvedValue(page([3], 1));
    await act(async () => {
      await latest.refresh();
    });
    expect(latest.items.map((n) => n.id)).toEqual([3]);
  });

  test("failed clearAll restores items and count", async () => {
    c.listNotifications.mockResolvedValue(page([1, 2], 2));
    c.clearAll.mockRejectedValue(new Error("nope"));
    await mount();
    await act(async () => {
      await expect(latest.clearAll()).rejects.toThrow("nope");
    });
    expect(latest.items).toHaveLength(2);
    expect(latest.unreadCount).toBe(1);
  });

  test("clearAll while pending is a no-op returning the same promise", async () => {
    c.listNotifications.mockResolvedValue(page([1], 1));
    const d = deferred<{ data: { updated: number } }>();
    c.clearAll.mockReturnValue(d.promise);
    await mount();
    let p1!: Promise<void>;
    let p2!: Promise<void>;
    await act(async () => {
      p1 = latest.clearAll();
      p2 = latest.clearAll();
    });
    expect(c.clearAll).toHaveBeenCalledTimes(1);
    expect(p1).toBe(p2);
    await act(async () => {
      d.resolve({ data: { updated: 1 } });
      await p1;
    });
  });

  test("loadMore appends page 2 without duplicates and ends hasMore", async () => {
    c.listNotifications.mockResolvedValueOnce(page([1, 2], 3));
    await mount();
    expect(latest.hasMore).toBe(true);
    c.listNotifications.mockResolvedValueOnce(page([2, 3], 3));
    await act(async () => {
      await latest.loadMore();
    });
    expect(c.listNotifications.mock.calls[1][0]).toBe(2);
    expect(latest.items.map((n) => n.id)).toEqual([1, 2, 3]);
    expect(latest.hasMore).toBe(false);
  });

  test("refresh resets paging to page 1", async () => {
    c.listNotifications.mockResolvedValueOnce(page([1, 2], 4));
    await mount();
    c.listNotifications.mockResolvedValueOnce(page([3, 4], 4));
    await act(async () => {
      await latest.loadMore();
    });
    c.listNotifications.mockResolvedValueOnce(page([1, 2], 4));
    await act(async () => {
      await latest.refresh();
    });
    c.listNotifications.mockResolvedValueOnce(page([3, 4], 4));
    await act(async () => {
      await latest.loadMore();
    });
    expect(c.listNotifications.mock.calls[3][0]).toBe(2);
  });

  describe("targeted rollback and paging after remove", () => {
    test("markUnread failure keeps a concurrently read item read", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2], 2, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 1 } });
      const d = deferred<void>();
      c.markUnread.mockReturnValue(d.promise);
      c.markRead.mockResolvedValue(undefined);
      await mount();
      let p!: Promise<void>;
      await act(async () => {
        p = latest.markUnread(1);
      });
      await act(async () => {
        await latest.markRead(2);
      });
      expect(latest.unreadCount).toBe(1);
      await act(async () => {
        d.reject(new Error("x"));
        await p.catch(() => undefined);
      });
      expect(latest.items.find((n) => n.id === 2)?.read_at).not.toBeNull();
      expect(latest.items.find((n) => n.id === 1)?.read_at).toBe("2026-12-15T01:00:00Z");
      expect(latest.unreadCount).toBe(0);
    });

    test("markUnread failure keeps a concurrently removed item removed", async () => {
      c.listNotifications.mockResolvedValue(page([1, 3], 2, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 1 } });
      const d = deferred<void>();
      c.markUnread.mockReturnValue(d.promise);
      c.remove.mockResolvedValue(undefined);
      await mount();
      let p!: Promise<void>;
      await act(async () => {
        p = latest.markUnread(1);
      });
      await act(async () => {
        await latest.remove(3);
      });
      await act(async () => {
        d.reject(new Error("x"));
        await p.catch(() => undefined);
      });
      expect(latest.items.map((n) => n.id)).toEqual([1]);
      expect(latest.unreadCount).toBe(0);
    });

    test("two markUnread on different ids: only the failing one rolls back", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2], 2, [1, 2]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 0 } });
      const d1 = deferred<void>();
      const d2 = deferred<void>();
      c.markUnread.mockReturnValueOnce(d1.promise).mockReturnValueOnce(d2.promise);
      await mount();
      let p1!: Promise<void>;
      let p2!: Promise<void>;
      await act(async () => {
        p1 = latest.markUnread(1);
        p2 = latest.markUnread(2);
      });
      expect(latest.unreadCount).toBe(2);
      await act(async () => {
        d1.reject(new Error("x"));
        d2.resolve();
        await p1.catch(() => undefined);
        await p2;
      });
      expect(latest.items.find((n) => n.id === 1)?.read_at).not.toBeNull();
      expect(latest.items.find((n) => n.id === 2)?.read_at).toBeNull();
      expect(latest.unreadCount).toBe(1);
    });

    const unreadIn = () => latest.items.filter((n) => !n.read_at).length;

    test("markUnread failure on an already-unread item changes nothing", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2], 2));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 2 } });
      c.markUnread.mockRejectedValue(new Error("x"));
      await mount();
      await act(async () => {
        await expect(latest.markUnread(1)).rejects.toThrow("x");
      });
      expect(latest.items.every((n) => n.read_at === null)).toBe(true);
      expect(latest.unreadCount).toBe(2);
      expect(latest.unreadCount).toBe(unreadIn());
    });

    test("markUnread failure after concurrent remove does not double-decrement", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2, 3], 3, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 2 } });
      const d = deferred<void>();
      c.markUnread.mockReturnValue(d.promise);
      c.remove.mockResolvedValue(undefined);
      await mount();
      let p!: Promise<void>;
      await act(async () => {
        p = latest.markUnread(1);
      });
      await act(async () => {
        await latest.remove(1);
      });
      await act(async () => {
        d.reject(new Error("x"));
        await p.catch(() => undefined);
      });
      expect(latest.unreadCount).toBe(unreadIn());
      expect(latest.unreadCount).toBe(2);
    });

    test("markUnread failure after concurrent markRead does not double-decrement", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2, 3, 4], 4, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 3 } });
      const d = deferred<void>();
      c.markUnread.mockReturnValue(d.promise);
      c.markRead.mockResolvedValue(undefined);
      await mount();
      let p!: Promise<void>;
      await act(async () => {
        p = latest.markUnread(1);
      });
      await act(async () => {
        await latest.markRead(1);
      });
      await act(async () => {
        d.reject(new Error("x"));
        await p.catch(() => undefined);
      });
      expect(latest.unreadCount).toBe(unreadIn());
      expect(latest.unreadCount).toBe(3);
    });

    test("markUnread failure after a mid-flight refresh stays consistent", async () => {
      c.listNotifications.mockResolvedValue(page([1, 2, 3], 3, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 2 } });
      const d = deferred<void>();
      c.markUnread.mockReturnValue(d.promise);
      await mount();
      let p!: Promise<void>;
      await act(async () => {
        p = latest.markUnread(1);
      });
      c.listNotifications.mockResolvedValue(page([1, 2, 3], 3, [1]));
      c.fetchUnreadCount.mockResolvedValue({ data: { unread_count: 2 } });
      await act(async () => {
        await latest.refresh();
      });
      await act(async () => {
        d.reject(new Error("x"));
        await p.catch(() => undefined);
      });
      expect(latest.unreadCount).toBe(2);
      expect(latest.unreadCount).toBe(unreadIn());
    });

    // Fake server paging over a mutable id list, limit 2.
    const serve = (ids: number[]) =>
      c.listNotifications.mockImplementation(async (pg: number) =>
        page(ids.slice((pg - 1) * 2, pg * 2), ids.length),
      );

    test("remove down to total turns hasMore false", async () => {
      const ids = [1, 2, 3];
      serve(ids);
      c.remove.mockResolvedValue(undefined);
      await mount();
      expect(latest.hasMore).toBe(true);
      await act(async () => {
        await latest.remove(1);
      });
      await act(async () => {
        await latest.remove(2);
      });
      ids.splice(0, 2);
      expect(latest.items).toEqual([]);
      await act(async () => {
        await latest.loadMore();
      });
      expect(latest.items.map((n) => n.id)).toEqual([3]);
      expect(latest.hasMore).toBe(false);
    });

    test("removing the last loaded item keeps hasMore false (total decremented)", async () => {
      const ids = [1, 2, 3];
      serve(ids);
      c.remove.mockResolvedValue(undefined);
      await mount();
      await act(async () => {
        await latest.loadMore();
      });
      expect(latest.hasMore).toBe(false);
      await act(async () => {
        await latest.remove(3);
      });
      expect(latest.items.map((n) => n.id)).toEqual([1, 2]);
      expect(latest.hasMore).toBe(false);
    });

    test("loadMore after remove does not skip the shifted item", async () => {
      const ids = [1, 2, 3, 4, 5];
      serve(ids);
      c.remove.mockResolvedValue(undefined);
      await mount();
      await act(async () => {
        await latest.remove(1);
      });
      ids.splice(0, 1);
      await act(async () => {
        await latest.loadMore();
      });
      expect(latest.items.map((n) => n.id)).toEqual([2, 3, 4, 5]);
      expect(latest.hasMore).toBe(false);
    });

    test("an empty next page flips hasMore false", async () => {
      c.listNotifications.mockResolvedValueOnce(page([1, 2], 5));
      await mount();
      expect(latest.hasMore).toBe(true);
      c.listNotifications.mockResolvedValueOnce(page([], 5));
      await act(async () => {
        await latest.loadMore();
      });
      expect(latest.hasMore).toBe(false);
    });
  });
});
