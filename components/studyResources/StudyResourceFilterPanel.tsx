"use client";

import React, { useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import FilterAccordion from "./FilterAccordion";
import CourseCombobox from "./CourseCombobox";
import FacetGroups from "./FacetGroups";
import type { FacetGroupSpec } from "./facetConfig";
import type {
  FacetKey,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";

/**
 * The sidebar input treatment, matching the Find College filter card: neutral
 * slate fill, hairline border, and a focus ring in the page's brand blue.
 */
export const FILTER_INPUT_CLASS =
  "h-11 w-full rounded-lg border border-[#CDD2E4] bg-white px-3 text-sm text-[#0B1035] outline-none transition placeholder:text-[#8A90A8] focus:border-[#2433F5] focus:ring-1 focus:ring-[#2433F5]";

interface StudyResourceFilterPanelProps {
  courseFilter: string;
  onCourseChange: (value: string) => void;
  yearFilter: string;
  onYearChange: (value: string) => void;
  yearOptions: string[];
  onReset: () => void;
  /**
   * The "Can unlock now" filter, which is `?affordable=1`.
   *
   * `checked` is read from the URL and the press is reported upward; the panel
   * holds no state of its own, so a reload, a shared link and this checkbox
   * cannot disagree. Omit both and the control is not drawn at all.
   */
  affordableOnly?: boolean;
  onAffordableChange?: (next: boolean) => void;
  /**
   * Hidden while the coin gate is off, which is how this panel already treats a
   * control that cannot narrow anything: there is no resource-type selector
   * here either, for the same reason. A checkbox that provably removes nothing
   * is not a control, it is a promise the page cannot keep.
   *
   * The page also withholds it until the request has come back at all, so it is
   * never offered on a guess and then taken back.
   */
  affordableAvailable?: boolean;
  /**
   * Whether the viewer is signed in, and the only thing the caption below the
   * checkbox is about. Omit it and no caption is drawn, so a surface that does
   * not know the answer says nothing rather than guessing.
   *
   * A signed-out visitor keeps the control: hiding a filter because of who you
   * are is the walled-in feeling this whole feature exists to take away, and the
   * page is honest about it — with no wallet to read, nothing is *known* to be
   * out of reach, so nothing is removed. That is the same rule the filter uses
   * everywhere else, and the caption is what stops the checked box from reading
   * as a promise the page is not keeping.
   */
  signedIn?: boolean;
  /** Passed inside the mobile drawer only, to render the close button. */
  onClose?: () => void;
  /**
   * The catalogue facets (level, faculty, subject and so on). Optional as a
   * bundle: omit `facetGroups` and the panel is exactly the course/year card it
   * was, which is what the type-less renders and the tests mount.
   */
  facetGroups?: FacetGroupSpec[];
  facetOptions?: FacetOptions;
  facetSelection?: FacetSelection;
  onFacetToggle?: (key: FacetKey, value: string) => void;
  onFacetClear?: (key: FacetKey) => void;
  date?: string;
  onDateChange?: (value: string) => void;
  minRating?: number;
  onMinRatingChange?: (value: number) => void;
  /** How many filters are active, for the badge beside the title. */
  activeCount?: number;
  /**
   * The Study Notes board's card: facet groups only (no course or year), larger
   * headings, and Reset offered only once something is applied.
   */
  notesLayout?: boolean;
  /** Removable applied filters, shown in the header popover when present. */
  chips?: { id: string; label: string; remove: () => void }[];
}

/**
 * Every collection filter, stacked vertically in the same card the Find College
 * sidebar uses. The desktop page shows it in the left column; the mobile drawer
 * shows the very same panel, so there is only one filter markup to maintain.
 *
 * There is no resource-type control: a category page is already pinned to one
 * type by its route, and the unfiltered catalog is a single mixed listing, so
 * a type selector would either be inert or meaningless. Course and year narrow
 * a collection, and so does "Can unlock now" — which is drawn only while the
 * coin gate is on, for the same reason the type selector is absent.
 */
export default function StudyResourceFilterPanel({
  courseFilter,
  onCourseChange,
  yearFilter,
  onYearChange,
  yearOptions,
  onReset,
  affordableOnly = false,
  onAffordableChange,
  affordableAvailable = false,
  signedIn,
  onClose,
  facetGroups,
  facetOptions = {},
  facetSelection = {},
  onFacetToggle,
  onFacetClear,
  date,
  onDateChange,
  minRating,
  onMinRatingChange,
  activeCount = 0,
  chips = [],
  notesLayout = false,
}: StudyResourceFilterPanelProps) {
  const [chipsOpen, setChipsOpen] = useState(false);
  // Both, or neither: a checkbox with no handler would be a control that lies.
  const showAffordable =
    affordableAvailable && typeof onAffordableChange === "function";

  return (
    <div
      className={`relative w-full border border-[#E4E7F2] bg-white ${notesLayout ? "rounded-2xl p-[22px]" : "rounded-[14px] p-5"}`}
    >
      <div className="mb-1 flex items-center justify-between gap-3 border-b border-[#E4E7F2] pb-4">
        <div className="flex items-center gap-3">
          <SlidersHorizontal
            size={18}
            className="text-[#0B1035]"
            aria-hidden="true"
          />
          <h2
            className={`m-0 font-bold text-[#0B1035] ${notesLayout ? "text-2xl tracking-[-0.01em]" : "text-base"}`}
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
                {notesLayout ? `Applied (${chips.length})` : `${chips.length} applied`}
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
          ) : notesLayout && !affordableOnly ? null : (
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

      {!notesLayout && (
        <>
          <FilterSection
            title="Course"
            count={courseFilter ? 1 : 0}
            onClear={() => onCourseChange("")}
            divider={false}
          >
            <CourseCombobox
              value={courseFilter}
              onChange={onCourseChange}
              allowEmpty
              emptyLabel="All courses"
              placeholder="All courses"
              inputClassName={FILTER_INPUT_CLASS}
            />
          </FilterSection>

          <FilterSection
            title="Year"
            count={yearFilter ? 1 : 0}
            onClear={() => onYearChange("")}
          >
            <select
              value={yearFilter}
              onChange={(e) => onYearChange(e.target.value)}
              aria-label="Filter by year"
              className={FILTER_INPUT_CLASS}
            >
              <option value="">All years</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </FilterSection>
        </>
      )}

      {facetGroups &&
        facetGroups.length > 0 &&
        onFacetToggle &&
        onFacetClear && (
          <FacetGroups
            groups={facetGroups}
            large={notesLayout}
            options={facetOptions}
            selection={facetSelection}
            onToggle={onFacetToggle}
            onClear={onFacetClear}
            date={date}
            onDateChange={onDateChange}
            minRating={minRating}
            onMinRatingChange={onMinRatingChange}
          />
        )}

      {/*
        The third filter, in the panel's own `pb-4` closing rhythm so the card
        reads as one list rather than a form with something bolted on the end.
        The label wraps the input, which gives the checkbox its accessible name
        without an `id` — and the panel renders twice on a page (sidebar and
        drawer), so a fixed id would be duplicated in the document.

        The box is the house `.custom-checkbox`, the same one the Find College
        filter card this panel copies uses: slate hairline, blue when checked.
        No new colour, and nothing else in the panel shifts.
      */}
      {showAffordable && (
        <div className="border-t border-[#E4E7F2] py-4">
          <label className="group flex w-full cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={affordableOnly}
              onChange={(event) => onAffordableChange?.(event.target.checked)}
              className="custom-checkbox"
            />
            <span className="text-[14.5px] text-[#475569] transition-colors group-hover:text-gray-900">
              Can unlock now
            </span>
          </label>
          {/*
            The caption, in the panel's own body grey, and only for a viewer who
            is not signed in — the one case where the box above is checked and
            provably removing nothing. It states the reason rather than
            apologising for it: the page has no balance to compare against yet,
            and unknown is not a refusal. The line costs no control and no
            colour that is not already in this card.
          */}
          {signedIn === false && (
            <p className="mt-2 pl-7 text-[12.5px] leading-relaxed text-gray-500">
              Sign in and this checks your balance.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** One accordion section, open by default: course and year are short. */
function FilterSection({
  title,
  children,
  count,
  onClear,
  divider = true,
}: {
  title: string;
  children: React.ReactNode;
  count: number;
  onClear: () => void;
  divider?: boolean;
}) {
  const [open, setOpen] = useState(true);

  return (
    <FilterAccordion
      title={title}
      open={open}
      onToggle={() => setOpen((previous) => !previous)}
      count={count}
      onClear={onClear}
      divider={divider}
    >
      {children}
    </FilterAccordion>
  );
}
