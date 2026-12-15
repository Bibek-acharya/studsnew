"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { SupportTicketSummary } from "@/services/support.api";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatWhen, splitTickets, statusChip, topicLabel } from "./supportHelpers";
import { btnLink, card } from "./helpStyles";
import RetryError from "./RetryError";

interface TicketListProps {
  tickets: SupportTicketSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNew: () => void;
  onOpen: (ticket: SupportTicketSummary) => void;
  tab: 0 | 1;
  onTab: (tab: 0 | 1) => void;
}

const TABS = ["open", "resolved"] as const;

export default function TicketList({
  tickets,
  loading,
  error,
  onRetry,
  onNew,
  onOpen,
  tab,
  onTab,
}: TicketListProps) {
  const { open, resolved } = splitTickets(tickets);
  const shown = tab === 0 ? open : resolved;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [now] = useState(() => new Date());

  const labels = [`Open (${open.length})`, `Resolved (${resolved.length})`];

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (tab === 0 ? 1 : 0) as 0 | 1;
    onTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section aria-labelledby="help-tickets-h" className={`${card} flex flex-col gap-[14px] p-5`}>
      <div className="flex items-center justify-between gap-[10px]">
        <h2 id="help-tickets-h" className="text-[17px] font-bold text-[#0B1035]">
          My requests
        </h2>
        <button type="button" onClick={onNew} className={btnLink}>
          + New
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Request status"
        className="inline-flex flex-wrap gap-1 self-start rounded-xl bg-[#EEF0F6] p-[5px]"
      >
        {TABS.map((key, i) => {
          const on = tab === i;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`help-tab-${key}`}
              aria-selected={on}
              aria-controls="help-tickets-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => onTab(i as 0 | 1)}
              onKeyDown={onTabKey}
              className={`h-[34px] rounded-[9px] px-3 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] ${
                on ? "bg-white text-[#0000F0] shadow-[0_1px_3px_rgba(11,16,53,0.1)]" : "text-[#5B6178]"
              }`}
            >
              {loading ? labels[i].replace(/\(\d+\)/, "") : labels[i]}
            </button>
          );
        })}
      </div>

      <div
        id="help-tickets-panel"
        role="tabpanel"
        aria-labelledby={`help-tab-${TABS[tab]}`}
        className="flex flex-col gap-[10px]"
      >
        {loading ? (
          <div aria-busy="true" aria-label="Loading requests" className="flex flex-col gap-[10px]">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-xl border border-[#E4E7F2] p-[14px]">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <RetryError message={error} onRetry={onRetry} />
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-2 py-[18px] text-center">
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" />
              </svg>
            </span>
            <span className="text-[15px] font-bold text-[#0B1035]">
              {tab === 0 ? "No open requests" : "No resolved requests"}
            </span>
            <span className="text-[13px] leading-normal text-[#5B6178]">
              {tab === 0
                ? "Stuck on something? Create a ticket and our team will reply in Notifications and by email."
                : "Requests we’ve solved are kept here."}
            </span>
          </div>
        ) : (
          <ul className="flex flex-col gap-[10px]">
            {shown.map((t) => {
              const chip = statusChip(t.status);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(t)}
                    aria-label={`${t.code}: ${t.subject}, ${chip.label}. Open conversation`}
                    className="flex w-full flex-col gap-1.5 rounded-xl border border-[#E4E7F2] p-[14px] text-left transition-colors hover:border-[#CDD2E4] hover:bg-[#FAFBFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0]"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-xs font-semibold text-[#5B6178]">
                        #{t.code} · {topicLabel(t.topic)}
                      </span>
                      <span
                        className="shrink-0 rounded-full px-[10px] py-[3px] text-xs font-bold"
                        style={{ color: chip.fg, background: chip.bg }}
                      >
                        {chip.label}
                      </span>
                    </span>
                    <span className="break-words text-sm font-semibold text-[#0B1035]">{t.subject}</span>
                    {t.last_preview && (
                      <span className="line-clamp-2 break-words text-[13px] leading-normal text-[#5B6178]">
                        {t.last_preview}
                      </span>
                    )}
                    <span className="text-xs text-[#8A90A8]">{formatWhen(t.last_message_at, now)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
