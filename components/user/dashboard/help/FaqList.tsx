"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FaqViewItem } from "./helpTopics";
import { topicLabel } from "./supportHelpers";
import { btnLink, btnPrimary, card } from "./helpStyles";
import { Skeleton } from "@/components/ui/Skeleton";
import RetryError from "./RetryError";

interface FaqListProps {
  title: string;
  items: FaqViewItem[];
  filtered: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClearFilter: () => void;
  onCreateTicket: () => void;
}

export default function FaqList({
  title,
  items,
  filtered,
  loading,
  error,
  onRetry,
  onClearFilter,
  onCreateTicket,
}: FaqListProps) {
  const [open, setOpen] = useState<Set<number>>(() => new Set());

  const toggle = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section
      aria-labelledby="help-faq-h"
      className={`${card} flex min-w-0 flex-col gap-1.5 px-5 py-5 sm:px-6 sm:py-[22px] flex-[999_1_560px]`}
    >
      <div className="flex flex-wrap items-center justify-between gap-[10px] pb-[10px]">
        <h2 id="help-faq-h" className="text-lg font-bold text-[#0B1035]">
          {title}
        </h2>
        {filtered && (
          <button type="button" onClick={onClearFilter} className={btnLink}>
            Clear filter
          </button>
        )}
      </div>

      {loading ? (
        <div aria-busy="true" aria-label="Loading questions" className="flex flex-col">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2 border-t border-[#EEF0F6] py-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </div>
      ) : error ? (
        <RetryError message={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-[10px] py-6 text-center">
          <span className="text-[15px] font-semibold text-[#0B1035]">No answers found</span>
          <span className="text-sm text-[#5B6178]">
            {filtered
              ? "Try other words, or ask our team directly."
              : "There are no help articles yet. Ask our team directly."}
          </span>
          <button type="button" onClick={onCreateTicket} className={btnPrimary}>
            Create a ticket
          </button>
        </div>
      ) : (
        <ul className="flex flex-col">
          {items.map((f) => {
            const expanded = open.has(f.id);
            const panelId = `faq-a-${f.id}`;
            return (
              <li key={f.id} className="border-t border-[#EEF0F6]">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => toggle(f.id)}
                  className="flex w-full items-center gap-3 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0]"
                >
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-semibold text-[#0B1035]">{f.question}</span>
                    <span className="text-xs text-[#8A90A8]">{topicLabel(f.topic)}</span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-[18px] w-[18px] flex-none text-[#5B6178] transition-transform ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
                {expanded && (
                  <p
                    id={panelId}
                    className="mb-4 whitespace-pre-line rounded-[10px] bg-[#F6F7FB] px-4 py-[14px] text-sm leading-relaxed text-[#2E3450]"
                  >
                    {f.answer}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
