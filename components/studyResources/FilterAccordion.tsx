"use client";

import React, { useId } from "react";
import { ChevronDown } from "lucide-react";

interface FilterAccordionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  /** How many values are active in this section; shown beside the title. */
  count?: number;
  /** Shown in the header when something is active (a per-section "Clear"). */
  onClear?: () => void;
  /** Draw the hairline above the section; the first one in a card skips it. */
  divider?: boolean;
  children: React.ReactNode;
}

/**
 * One collapsible filter section. The header is a real button with
 * `aria-expanded`/`aria-controls`; the body stays mounted while closed (hidden,
 * not removed) so a typed subject search or a scroll position survives a
 * collapse. The section's Clear lives in the body, because a button nested in a
 * button is invalid.
 */
export default function FilterAccordion({
  title,
  open,
  onToggle,
  count = 0,
  onClear,
  divider = true,
  children,
}: FilterAccordionProps) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  return (
    <div className={divider ? "border-t border-[#E4E7F2]" : ""}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="group flex min-h-[58px] w-full min-w-0 items-center gap-2 border-0 bg-transparent py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
      >
        <span className="min-w-0 flex-1 text-[17px] font-semibold text-[#0B1035] group-hover:text-[#2433F5]">
          {title}
        </span>
        {count > 0 && (
          <span className="text-xs font-semibold text-[#2433F5]">
            <span className="sr-only">{count} selected</span>
            <span aria-hidden="true">{count}</span>
          </span>
        )}
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={`shrink-0 text-[#5B6178] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div id={panelId} hidden={!open} className="pb-4">
        {onClear && count > 0 && (
          <div className="-mt-1 mb-1 flex justify-end">
            <button
              type="button"
              onClick={onClear}
              className="min-h-[30px] border-0 bg-transparent px-0.5 text-xs font-semibold text-[#2433F5] hover:text-[#1726C4]"
            >
              Clear
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
