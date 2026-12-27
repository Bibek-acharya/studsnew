"use client";

import React, { useId, useState } from "react";
import FilterAccordion from "./FilterAccordion";
import { Search } from "lucide-react";
import type {
  FacetKey,
  FacetOption,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";
import type { FacetGroupSpec } from "./facetConfig";

interface FacetGroupsProps {
  groups: FacetGroupSpec[];
  options: FacetOptions;
  selection: FacetSelection;
  onToggle: (key: FacetKey, value: string) => void;
  onClear: (key: FacetKey) => void;
}

interface ShownOption {
  value: string;
  label: string;
  count: number | null;
}

/**
 * Builds the options to draw: a fixed vocabulary shows every entry (dimmed when
 * nothing carries it yet), a free one shows what the catalogue really holds, and
 * a value the student already ticked is never dropped from under them.
 */
function shownOptions(
  group: FacetGroupSpec,
  fetched: FacetOption[] | undefined,
  picked: string[],
): ShownOption[] {
  const counts = new Map(
    (fetched ?? []).map((o) => [o.value.toLowerCase(), o.count]),
  );
  let base: ShownOption[];
  if (group.labelled) {
    base = group.labelled.map((o) => ({
      value: o.value,
      label: o.label,
      // Counts come from the API when it reports this facet; a catalogue that
      // does not still shows the bare option rather than a false zero.
      count: fetched ? (counts.get(o.value.toLowerCase()) ?? 0) : null,
    }));
  } else if (group.fixed) {
    base = group.fixed.map((value) => ({
      value,
      label: value,
      count: counts.get(value.toLowerCase()) ?? 0,
    }));
  } else {
    base = (fetched ?? []).map((o) => ({
      value: o.value,
      label: o.value,
      count: o.count,
    }));
  }
  if (group.key === "year") base.sort((a, b) => b.value.localeCompare(a.value));
  // A fixed list still has to offer whatever else the catalogue really holds.
  [...(fetched ?? []).map((o) => o.value), ...picked].forEach((value) => {
    if (!base.some((o) => o.value.toLowerCase() === value.toLowerCase())) {
      base.push({
        value,
        label: value,
        count: counts.get(value.toLowerCase()) ?? 0,
      });
    }
  });
  return base;
}

const isPicked = (picked: string[], value: string) =>
  picked.some((p) => p.toLowerCase() === value.toLowerCase());

function CountPill({ count }: { count: number }) {
  return (
    <span className="min-w-[26px] rounded-full bg-[#F1F2F8] px-[7px] py-px text-center text-xs font-semibold text-[#5B6178]">
      {count}
    </span>
  );
}

function GroupBody({
  group,
  shown,
  picked,
  onToggle,
  onClear,
  hint,
}: {
  onClear: () => void;
  hint?: string;
  group: FacetGroupSpec;
  shown: ShownOption[];
  picked: string[];
  onToggle: (value: string) => void;
}) {
  const [subjectQuery, setSubjectQuery] = useState("");
  const searchId = useId();

  if (group.ui === "pill") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {shown.map((option) => {
          const on = isPicked(picked, option.value);
          return (
            <label key={option.value} className="cursor-pointer">
              <input
                type="checkbox"
                checked={on}
                onChange={() => onToggle(option.value)}
                className="peer sr-only"
              />
              <span
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2433F5] ${
                  on
                    ? "border-[#2433F5] bg-[#ECEEFF] text-[#2433F5]"
                    : "border-[#E4E7F2] bg-white text-[#2E3450]"
                } ${option.count === 0 && !on ? "opacity-50" : ""}`}
              >
                {option.label}
                {option.count !== null && (
                  <span className={`text-[11px] ${on ? "text-[#2433F5]" : "text-[#8A90A8]"}`}>
                    {option.count}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  if (group.ui === "radio") {
    const rows = [...shown, { value: "", label: "All years", count: null }];
    return (
      <div role="radiogroup" aria-label={group.label} className="flex flex-col">
        {rows.map((option) => (
          <label key={option.value || "all"} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-[#2E3450]">
            <input
              type="radio"
              name={searchId}
              checked={option.value ? isPicked(picked, option.value) : picked.length === 0}
              onChange={() => (option.value ? onToggle(option.value) : onClear())}
              className="h-[18px] w-[18px] shrink-0 accent-[#2433F5]"
            />
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {option.count !== null && <CountPill count={option.count} />}
          </label>
        ))}
      </div>
    );
  }

  const matching =
    group.ui === "search" && subjectQuery.trim()
      ? shown.filter(
          (o) =>
            isPicked(picked, o.value) ||
            o.label.toLowerCase().includes(subjectQuery.trim().toLowerCase()),
        )
      : shown;
  // The board keeps what is ticked at the top of a searchable list.
  const visible =
    group.ui === "search"
      ? [...matching].sort((a, b) => Number(isPicked(picked, b.value)) - Number(isPicked(picked, a.value)))
      : matching;

  return (
    <div className="flex flex-col gap-1">
      {group.ui === "search" && (
        <div className="relative mb-1.5">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6178]"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            Search {group.label.toLowerCase()}
          </label>
          <input
            id={searchId}
            type="search"
            value={subjectQuery}
            onChange={(e) => setSubjectQuery(e.target.value)}
            placeholder={
              group.key === "subject"
                ? "Find a subject"
                : `Search ${group.label.toLowerCase().replace(" / ", " or ")}`
            }
            className="h-10 w-full rounded-lg border border-[#CDD2E4] bg-white pl-9 pr-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
          />
        </div>
      )}
      <div
        className={`flex flex-col ${
          group.scroll || group.ui === "search"
            ? "no-scrollbar max-h-[252px] overflow-y-auto pr-1"
            : ""
        }`}
      >
        {visible.length === 0 && (
          <p className="m-0 py-2 text-[13px] text-[#5B6178]">
            {group.ui === "search" && subjectQuery.trim()
              ? "No matches."
              : "Nothing tagged yet."}
          </p>
        )}
        {visible.map((option) => {
          const on = isPicked(picked, option.value);
          const empty = option.count === 0 && !on;
          return (
            <label
              key={option.value}
              className={`flex min-h-9 cursor-pointer items-center gap-2.5 text-sm ${
                on ? "font-semibold text-[#0B1035]" : "text-[#2E3450]"
              } ${empty ? "opacity-50" : ""}`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => onToggle(option.value)}
                className="h-[18px] w-[18px] shrink-0 accent-[#2433F5]"
              />
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {option.count !== null && <CountPill count={option.count} />}
            </label>
          );
        })}
      </div>
      {hint && <p className="m-0 mt-1.5 text-xs text-[#5B6178]">{hint}</p>}
    </div>
  );
}

/**
 * The catalogue facet groups of the filter card. Controlled: the page owns the
 * selection and the options, this only draws them, so the sidebar and the
 * mobile drawer (which render the same panel) can never disagree.
 */
export default function FacetGroups({
  groups,
  options,
  selection,
  onToggle,
  onClear,
}: FacetGroupsProps) {
  // Every section starts closed, as on the design boards.
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <div>
      {groups.map((group, index) => {
        const picked = selection[group.key] ?? [];
        const shown = shownOptions(group, options[group.key], picked);
        return (
          <FilterAccordion
            key={group.key}
            // No line under the card heading.
            divider={index > 0}
            title={group.label}
            open={open[group.key] ?? false}
            onToggle={() => setOpen((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
            count={picked.length}
            onClear={() => onClear(group.key)}
          >
            <GroupBody
              group={group}
              shown={shown}
              picked={picked}
              // A radio group holds one value: drop the old one first.
              onToggle={(value) => {
                if (group.ui === "radio") onClear(group.key);
                onToggle(group.key, value);
              }}
              onClear={() => onClear(group.key)}
              hint={
                group.key === "subject"
                  ? selection.level?.length || selection.faculty?.length
                    ? `${shown.length} subjects for your level and faculty`
                    : "Choose a level or faculty to narrow this list"
                  : undefined
              }
            />
          </FilterAccordion>
        );
      })}
    </div>
  );
}
