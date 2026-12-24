"use client";

import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { myPostsApi, type PostComment } from "@/services/myPostsApi";
import RetryError from "@/components/user/dashboard/help/RetryError";
import { btnPrimary, field, iconButton, when } from "./postHelpers";

interface Props {
  postId: number;
  userId: number | undefined;
  /** Bumped by the page after a comment was deleted, to re-read the list. */
  version: number;
  onAdded: () => void;
  onDelete: (comment: PostComment) => void;
  onError: (message: string) => void;
}

export default function Comments({ postId, userId, version, onAdded, onDelete, onError }: Props) {
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const load = useCallback(
    () =>
      myPostsApi.comments(postId).then(
        (list) => {
          setFailed(false);
          setComments(list);
        },
        () => setFailed(true),
      ),
    [postId],
  );

  useEffect(() => {
    void load();
  }, [load, version]);

  const add = async () => {
    const content = text.trim();
    if (!content || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const created = await myPostsApi.addComment(postId, content);
      setComments((prev) => [created, ...(prev ?? [])]);
      setText("");
      onAdded();
    } catch {
      onError("Your comment could not be posted. Please try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  if (failed) return <RetryError message="We couldn’t load the comments." onRetry={load} />;
  return (
    <div className="flex flex-col gap-3 border-t border-[#EEF0F6] pt-3">
      {comments === null && <span className="text-sm text-[#5B6178]">Loading comments…</span>}
      {comments?.length === 0 && <span className="text-sm text-[#5B6178]">No comments yet.</span>}
      {comments?.map((c) => (
        <div key={c.id} className="flex items-start gap-2 rounded-xl bg-[#F6F7FB] px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <span className="text-[13px]">
              <strong className="text-[#0B1035]">{c.userName}<VerifiedBadge userId={c.userId} /></strong>
              <span className="ml-2 text-[#8A90A8]">{when(c.createdAt)}</span>
            </span>
            <p className="whitespace-pre-line break-words text-sm text-[#2E3450]">{c.content}</p>
            {c.replies > 0 && <span className="text-xs text-[#5B6178]">{c.replies} {c.replies === 1 ? "reply" : "replies"}</span>}
          </div>
          {userId !== undefined && c.userId === userId && (
            <button type="button" aria-label="Delete comment" onClick={() => onDelete(c)} className={iconButton}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2">
        <input aria-label="Write a comment" value={text} disabled={busy} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) void add(); }} placeholder="Write a comment…" className={`${field} h-11`} />
        <button type="button" onClick={add} disabled={busy || !text.trim()} className={btnPrimary}>Send</button>
      </div>
    </div>
  );
}
