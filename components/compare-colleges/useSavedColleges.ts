import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiService } from "@/services/api";
import type { CompareCollege } from "./compareData";

/** Bookmarks keep claimed colleges by institution and the rest by college, as the college cards do. */
const bookmarkOf = (college: Pick<CompareCollege, "id" | "institutionId">) =>
  college.institutionId
    ? { type: "institutions" as const, itemId: college.institutionId }
    : { type: "colleges" as const, itemId: college.id };

const loadBookmarks = async () => {
  const [institutions, colleges] = await Promise.all([
    apiService.getBookmarksByType("institutions"),
    apiService.getBookmarksByType("colleges"),
  ]);
  return { institutions, colleges };
};

/** Adds the colleges to the student's bookmarks, or removes them. Does nothing for those already so. */
export async function setSaved(colleges: Parameters<typeof bookmarkOf>[0][], saved: boolean) {
  const bookmarks = await loadBookmarks();
  await Promise.all(
    colleges.map(bookmarkOf).map(({ type, itemId }) => {
      const existing = bookmarks[type].find((b) => b.item_id === itemId);
      if (saved) return existing ? undefined : apiService.createBookmark(itemId, type);
      return existing && apiService.deleteBookmark(existing.id);
    }),
  );
}

/** Saves every compared college to the student's bookmarks, or removes them all. */
export function useSavedColleges(colleges: CompareCollege[], signedIn: boolean) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const wanted = colleges.map(bookmarkOf);
  const queryKey = ["compare-bookmarks"];
  const { data, isSuccess } = useQuery({
    queryKey,
    queryFn: loadBookmarks,
    enabled: signedIn,
  });
  const bookmarkId = ({ type, itemId }: (typeof wanted)[number]) =>
    data?.[type].find((b) => b.item_id === itemId)?.id;
  const saved = isSuccess && wanted.every(bookmarkId);

  const toggle = async () => {
    setBusy(true);
    try {
      await setSaved(colleges, !saved);
      toast.success(saved ? "Removed from your saved colleges" : "Colleges saved");
    } catch {
      toast.error("Could not update your saved colleges");
    } finally {
      await client.invalidateQueries({ queryKey });
      setBusy(false);
    }
  };

  return { saved, busy: busy || (signedIn && !isSuccess), toggle };
}
