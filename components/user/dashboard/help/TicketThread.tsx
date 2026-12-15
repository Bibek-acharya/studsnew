"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Paperclip } from "lucide-react";
import { supportApi, type SupportTicketDetail, type SupportTicketSummary } from "@/services/support.api";
import { Skeleton } from "@/components/ui/Skeleton";
import DialogShell from "./DialogShell";
import RetryError from "./RetryError";
import {
  REPLY_MAX,
  charCount,
  clampChars,
  formatWhen,
  statusChip,
  supportErrorMessage,
  topicLabel,
} from "./supportHelpers";
import { btnPrimary, fieldInput, fieldLabel } from "./helpStyles";

interface TicketThreadProps {
  ticket: SupportTicketSummary;
  onClose: () => void;
  /** Called after a reply lands so the list can refresh its preview and status. */
  onChanged: () => void;
}

export default function TicketThread({ ticket, onClose, onChanged }: TicketThreadProps) {
  const [detail, setDetail] = useState<SupportTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const inFlight = useRef(false);
  const [now, setNow] = useState(() => new Date());

  // Bumping the key re-runs the fetch; state is only set in promise callbacks.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    supportApi
      .get(ticket.id)
      .then((d) => {
        if (!alive) return;
        setDetail(d);
        setNow(new Date());
        setError(null);
      })
      .catch((err) => alive && setError(supportErrorMessage(err, "We couldn’t load this conversation.")))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [ticket.id, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const retry = () => {
    setLoading(true);
    setError(null);
    reload();
  };

  const current = detail ?? ticket;
  const chip = statusChip(current.status);
  const resolved = current.status === "resolved";
  const canSend = !resolved && !sending && reply.trim().length > 0 && !!detail;

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSend || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setReplyError(null);
    setRefreshFailed(false);
    let sent = false;
    try {
      await supportApi.reply(ticket.id, reply.trim());
      sent = true;
    } catch (err) {
      // Not sent: keep the typed text so the student can retry.
      setReplyError(supportErrorMessage(err, "We couldn’t send your reply. Please try again."));
      if ((err as { status?: number })?.status === 409) {
        reload();
        onChanged();
      }
    }
    if (sent) {
      setReply("");
      onChanged();
      await refreshThread();
    }
    inFlight.current = false;
    setSending(false);
  };

  /** Refetch after a successful reply; a failure here must not look like a failed send. */
  const refreshThread = async () => {
    try {
      setDetail(await supportApi.get(ticket.id));
      setNow(new Date());
      setRefreshFailed(false);
    } catch {
      setRefreshFailed(true);
    }
  };

  return (
    <DialogShell
      titleId="tt-title"
      onClose={onClose}
      title={
        <div className="flex flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5B6178]">
            #{current.code} · {topicLabel(current.topic)}
            <span
              className="rounded-full px-[10px] py-[3px] text-xs font-bold"
              style={{ color: chip.fg, background: chip.bg }}
            >
              {chip.label}
            </span>
          </span>
          <h2 id="tt-title" className="break-words text-[19px] font-bold">
            {current.subject}
          </h2>
        </div>
      }
    >
      {loading && !detail ? (
        <div aria-busy="true" aria-label="Loading conversation" className="flex flex-col gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-xl bg-[#F6F7FB] p-[14px]">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : error && !detail ? (
        <RetryError message={error} onRetry={retry} />
      ) : detail ? (
        <>
          <ol className="flex flex-col gap-3" aria-label="Conversation">
            {detail.messages.map((m) => {
              const mine = m.author_type === "student";
              return (
                <li
                  key={m.id}
                  className={`flex flex-col gap-1.5 rounded-xl p-[14px] ${
                    mine ? "bg-[#F6F7FB]" : "border border-[#DCE0FF] bg-[#F3F4FF]"
                  }`}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${mine ? "text-[#5B6178]" : "text-[#0000F0]"}`}>
                      {mine ? "You" : "Studsphere support"}
                    </span>
                    <time dateTime={m.created_at} className="text-[#8A90A8]">
                      {formatWhen(m.created_at, now)}
                    </time>
                  </span>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#2E3450]">
                    {m.body}
                  </p>
                  {m.has_attachment && (
                    <a
                      href={supportApi.attachmentUrl(detail.id, m.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 self-start rounded text-sm font-semibold text-[#2563EB] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0]"
                    >
                      <Paperclip className="h-4 w-4" aria-hidden="true" />
                      {m.attachment_name || "Attachment"}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>

          <form onSubmit={send} className="flex flex-col gap-1.5 border-t border-[#E4E7F2] pt-[14px]">
            <label htmlFor="tt-reply" className={fieldLabel}>
              Your reply
            </label>
            <textarea
              id="tt-reply"
              rows={3}
              value={reply}
              onChange={(e) => setReply(clampChars(e.target.value, REPLY_MAX))}
              disabled={resolved || sending}
              aria-describedby="tt-reply-note"
              placeholder={resolved ? "" : "Add more detail or answer our question"}
              className={`${fieldInput} resize-y py-[10px] disabled:cursor-not-allowed`}
            />
            <span id="tt-reply-note" className="flex justify-between gap-2 text-xs text-[#5B6178]">
              <span>
                {resolved
                  ? "This request is resolved, so replies are closed. Create a new ticket if you still need help."
                  : "We reply in Notifications and by email."}
              </span>
              {!resolved && (
                <span>
                  {charCount(reply)}/{REPLY_MAX}
                </span>
              )}
            </span>
            {replyError && (
              <p role="alert" className="rounded-[10px] bg-[#FDECEC] px-[14px] py-[10px] text-sm text-[#B91C1C]">
                {replyError}
              </p>
            )}
            {refreshFailed && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#FEF3C7] px-[14px] py-[10px] text-sm text-[#92400E]"
              >
                <span>Reply sent, but we couldn’t refresh the conversation.</span>
                <button
                  type="button"
                  onClick={refreshThread}
                  className="font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0]"
                >
                  Refresh
                </button>
              </div>
            )}
            <button type="submit" disabled={!canSend} className={`${btnPrimary} self-end`}>
              {sending ? "Sending…" : "Send reply"}
            </button>
          </form>
        </>
      ) : null}
    </DialogShell>
  );
}
