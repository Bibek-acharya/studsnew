"use client";

import { useCallback, useEffect, useState } from "react";
import { bookmarkApi } from "@/services/bookmark.api";

/** The bookmark `type` the backend stores study resources under. */
export const RESOURCE_BOOKMARK_TYPE = "study-resource";

/**
 * The signed-in student's bookmarked study resources: a map of resource id to
 * bookmark id (the id is what DELETE needs). Signed out, it stays empty and
 * `toggle` reports false so the caller can send them to sign in.
 */
const NONE: ReadonlyMap<number, number> = new Map();

export function useResourceBookmarks(signedIn: boolean) {
  const [saved, setSaved] = useState<Map<number, number>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    bookmarkApi
      .getBookmarksByType(RESOURCE_BOOKMARK_TYPE)
      .then((items) => {
        if (!cancelled) {
          setSaved(new Map(items.map((b) => [b.item_id, b.id])));
        }
      })
      .catch(() => {
        // Best effort: the grid works without bookmark state.
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /** Returns false when the student is signed out and nothing was done. */
  const toggle = useCallback(
    async (resourceId: number): Promise<boolean> => {
      if (!signedIn) return false;
      setError(null);
      const existing = saved.get(resourceId);
      try {
        if (existing !== undefined) {
          await bookmarkApi.deleteBookmark(existing);
          setSaved((prev) => {
            const next = new Map(prev);
            next.delete(resourceId);
            return next;
          });
        } else {
          await bookmarkApi.createBookmark(resourceId, RESOURCE_BOOKMARK_TYPE);
          // The create response's shape varies, so re-read for the new id.
          const items = await bookmarkApi.getBookmarksByType(
            RESOURCE_BOOKMARK_TYPE,
          );
          setSaved(new Map(items.map((b) => [b.item_id, b.id])));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save bookmark");
      }
      return true;
    },
    [saved, signedIn],
  );

  // Signed out there is nothing saved, whatever a previous session left here.
  return { saved: signedIn ? saved : NONE, toggle, error };
}
