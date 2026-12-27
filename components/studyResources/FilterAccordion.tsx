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
  large?: boolean;
}

/**
 * One collapsible filter section. The header is a real button with
 * `aria-expanded`/`aria-controls`; the body stays mounted while closed (hidden,
 * not removed) so a typed subject search or a scroll position survives a
 * collapse. The section's Clear sits beside the toggle, never inside it, because
 * a button nested in a button is invalid.
 */
export default function FilterAccordion({
  title,
  open,
  onToggle,
  count = 0,
  onClear,
  divider = true,
  children,
  large = false,
}: FilterAccordionProps) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  return (
    <div className={divider ? "border-t border-[#E4E7F2]" : ""}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className={`group flex ${large ? "min-h-[58px]" : "min-h-12"} min-w-0 flex-1 items-center gap-2 border-0 bg-transparent py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]`}
        >
          <span
            className={`${large ? "text-[17px] font-semibold" : "text-[13px] font-bold uppercase tracking-[0.06em]"} text-[#0B1035] group-hover:text-[#2433F5]`}
          >
            {title}
          </span>
          {count > 0 && large && (
            <span className="ml-auto text-xs font-semibold text-[#2433F5]">
              <span className="sr-only">{count} selected</span>
              <span aria-hidden="true">{count}</span>
            </span>
          )}
          {count > 0 && !large && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ECEEFF] px-1.5 text-xs font-bold text-[#2433F5]">
              <span className="sr-only">{count} selected</span>
              <span aria-hidden="true">{count}</span>
            </span>
          )}
          <ChevronDown
            size={large ? 20 : 16}
            aria-hidden="true"
            className={`${large && count > 0 ? "" : "ml-auto"} shrink-0 text-[#5B6178] transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
        {!large && onClear && count > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-8 shrink-0 border-0 bg-transparent px-1 text-xs font-semibold text-[#2433F5] hover:text-[#1726C4]"
          >
            Clear
          </button>
        )}
      </div>
      <div id={panelId} hidden={!open} className="pb-4">
        {large && onClear && count > 0 && (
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
