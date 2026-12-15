"use client";

import { HELP_TOPICS, type TopicKey } from "./helpTopics";
import { answerCount } from "./supportHelpers";
import { Skeleton } from "@/components/ui/Skeleton";

interface TopicGridProps {
  counts: Record<string, number>;
  selected: TopicKey | "";
  /** Called with the picked topic, or "" when the selected card is clicked again. */
  onPick: (topic: TopicKey | "") => void;
  loading?: boolean;
}

export default function TopicGrid({ counts, selected, onPick, loading = false }: TopicGridProps) {
  return (
    <section aria-labelledby="help-topics-h" className="flex flex-col gap-[14px]">
      <h2 id="help-topics-h" className="text-lg font-bold text-[#0B1035]">
        Browse by topic
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
        {HELP_TOPICS.map((t) => {
          const on = selected === t.key;
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? "" : t.key)}
              className={`flex items-start gap-3 rounded-[14px] border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] ${
                on
                  ? "border-[#0000F0] bg-[#F3F4FF]"
                  : "border-[#E4E7F2] bg-white hover:border-[#CDD2E4]"
              }`}
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[10px] bg-[#EEF0FF] text-[#0000F0]">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={t.icon} />
                </svg>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[15px] font-bold text-[#0B1035]">{t.label}</span>
                <span className="text-[13px] text-[#5B6178]">{t.desc}</span>
                {loading ? (
                  <Skeleton className="mt-1 h-3 w-16" />
                ) : (
                  <span className="mt-0.5 text-xs font-semibold text-[#0000F0]">
                    {answerCount(counts[t.key] ?? 0)}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
