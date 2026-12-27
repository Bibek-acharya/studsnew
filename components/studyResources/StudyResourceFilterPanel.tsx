"use client";

import React, { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import FacetGroups from "./FacetGroups";
import type { FacetGroupSpec } from "./facetConfig";
import type {
  FacetKey,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";

interface StudyResourceFilterPanelProps {
  onReset: () => void;
  /** `?affordable=1` is on: nothing here toggles it, but Reset must clear it. */
  affordableOnly?: boolean;
  /** Passed inside the mobile drawer only, to render the close button. */
  onClose?: () => void;
  facetGroups: FacetGroupSpec[];
  facetOptions: FacetOptions;
  facetSelection: FacetSelection;
  onFacetToggle: (key: FacetKey, value: string) => void;
  onFacetClear: (key: FacetKey) => void;
  /** How many filters are active, for the badge beside the title. */
  activeCount?: number;
  /** Removable applied filters, shown in the header popover when present. */
  chips?: { id: string; label: string; remove: () => void }[];
}

/**
 * Every collection filter, stacked vertically in the same card the Find College
 * sidebar uses. The desktop page shows it in the left column; the mobile drawer
 * shows the very same panel, so there is only one filter markup to maintain.
 *
 * There is no resource-type control: a category page is already pinned to one
 * type by its route.
 */
export default function StudyResourceFilterPanel({
  onReset,
  affordableOnly = false,
  onClose,
  facetGroups,
  facetOptions,
  facetSelection,
  onFacetToggle,
  onFacetClear,
  activeCount = 0,
  chips = [],
}: StudyResourceFilterPanelProps) {
  const [chipsOpen, setChipsOpen] = useState(false);

  return (
    <div className="relative w-full rounded-2xl border border-[#E4E7F2] bg-white p-[22px]">
      <div className="flex items-center justify-between gap-3 pb-2.5">
        <div className="flex items-center gap-3">
          {/* The board's own sliders mark: three rails with filled knobs. */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="text-[#0B1035]" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" />
            <circle cx="9" cy="6" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="16" cy="12" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="7" cy="18" r="2.5" fill="currentColor" stroke="none" />
          </svg>
          <h2
            className="m-0 text-2xl font-bold tracking-[-0.01em] text-[#0B1035]"
          >
            Filters
          </h2>
          {activeCount > 0 && (
            <span
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2433F5] px-1.5 text-xs font-bold text-white"
              aria-label={`${activeCount} active filters`}
            >
              {activeCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {chips.length > 0 ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setChipsOpen((v) => !v)}
                aria-expanded={chipsOpen}
                aria-haspopup="true"
                aria-controls="applied-filters"
                className="inline-flex min-h-9 items-center gap-1.5 border-0 bg-transparent px-0.5 text-[15px] font-semibold text-[#2433F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
              >
                Applied ({chips.length})
                <ChevronDown size={16} className={chipsOpen ? "rotate-180" : ""} aria-hidden="true" />
              </button>
              {chipsOpen && (
                <div
                  id="applied-filters"
                  role="group"
                  aria-label="Applied filters"
                  className="absolute right-0 top-[calc(100%+8px)] z-[12] flex min-w-[244px] max-w-[300px] flex-col gap-3.5 rounded-[14px] border border-[#E4E7F2] bg-white p-3.5 shadow-[0_18px_44px_rgba(11,16,53,0.18)]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {chips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        aria-label={`Remove filter ${chip.label}`}
                        onClick={chip.remove}
                        className="inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full border-0 bg-[#ECEEFF] px-3.5 text-[15px] font-medium text-[#2433F5]"
                      >
                        {chip.label}
                        <X size={14} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div className="h-px bg-[#E8EAF2]" />
                  <button
                    type="button"
                    onClick={() => {
                      setChipsOpen(false);
                      onReset();
                    }}
                    className="min-h-9 self-start border-0 bg-transparent px-0.5 text-base font-semibold text-[#DC2626]"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          ) : !affordableOnly ? null : (
            <button
              type="button"
              onClick={onReset}
              className="min-h-10 border-0 bg-transparent px-1 text-[13px] font-semibold text-[#2433F5] transition-colors hover:text-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <FacetGroups
        groups={facetGroups}
        options={facetOptions}
        selection={facetSelection}
        onToggle={onFacetToggle}
        onClear={onFacetClear}
      />
    </div>
  );
}
