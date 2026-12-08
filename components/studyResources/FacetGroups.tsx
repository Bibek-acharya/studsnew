"use client";

import React, { useId, useState } from "react";
import { Search } from "lucide-react";
import type {
  FacetKey,
  FacetOption,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";
import { DATE_CHOICES, type FacetGroupSpec } from "./facetConfig";

interface FacetGroupsProps {
  groups: FacetGroupSpec[];
  options: FacetOptions;
  selection: FacetSelection;
  onToggle: (key: FacetKey, value: string) => void;
  onClear: (key: FacetKey) => void;
  /** "Uploaded within" is a single choice, so it is not part of the selection. */
  date?: string;
  onDateChange?: (value: string) => void;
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
  const counts = new Map((fetched ?? []).map((o) => [o.value.toLowerCase(), o.count]));
  let base: ShownOption[];
  if (group.labelled) {
    base = group.labelled.map((o) => ({ value: o.value, label: o.label, count: null }));
  } else if (group.fixed) {
    base = group.fixed.map((value) => ({
      value,
      label: value,
      count: counts.get(value.toLowerCase()) ?? 0,
    }));
  } else {
    base = (fetched ?? []).map((o) => ({ value: o.value, label: o.value, count: o.count }));
  }
  picked.forEach((value) => {
    if (!base.some((o) => o.value.toLowerCase() === value.toLowerCase())) {
      base.push({ value, label: value, count: counts.get(value.toLowerCase()) ?? 0 });
    }
  });
  return base;
}

const isPicked = (picked: string[], value: string) =>
  picked.some((p) => p.toLowerCase() === value.toLowerCase());

function GroupBody({
  group,
  shown,
  picked,
  onToggle,
}: {
  group: FacetGroupSpec;
  shown: ShownOption[];
  picked: string[];
  onToggle: (value: string) => void;
}) {
  const [subjectQuery, setSubjectQuery] = useState("");
  const searchId = useId();

  if (group.ui === "pill") {
    return (
      <div className="flex flex-wrap gap-2">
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
                className={`inline-flex min-h-9 items-center rounded-lg border px-3.5 text-[13px] font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2433F5] ${
                  on
                    ? "border-[#2433F5] bg-[#ECEEFF] text-[#2433F5]"
                    : "border-[#E4E7F2] bg-white text-[#2E3450]"
                }`}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  const visible =
    group.ui === "search" && subjectQuery.trim()
      ? shown.filter((o) =>
          o.label.toLowerCase().includes(subjectQuery.trim().toLowerCase()),
        )
      : shown;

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
            placeholder="Find a subject"
            className="h-10 w-full rounded-lg border border-[#CDD2E4] bg-white pl-9 pr-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
          />
        </div>
      )}
      <div
        className={`flex flex-col ${
          group.scroll || group.ui === "search"
            ? "max-h-[252px] overflow-y-auto pr-1"
            : ""
        }`}
      >
        {visible.length === 0 && (
          <p className="m-0 py-2 text-[13px] text-[#5B6178]">
            {group.ui === "search" && subjectQuery.trim()
              ? "No subject matches."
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
              {option.count !== null && (
                <span className="text-xs text-[#5B6178]">{option.count}</span>
              )}
            </label>
          );
        })}
      </div>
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
  date = "",
  onDateChange,
}: FacetGroupsProps) {
  const uid = useId();

  return (
    <>
      {groups.map((group) => {
        const picked = selection[group.key] ?? [];
        const headingId = `${uid}-${group.key}`;
        return (
          <div
            key={group.key}
            role="group"
            aria-labelledby={headingId}
            className="mt-4 border-t border-[#E4E7F2] pt-4"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3
                id={headingId}
                className="m-0 text-[13px] font-bold uppercase tracking-[0.06em] text-[#0B1035]"
              >
                {group.label}
              </h3>
              {picked.length > 0 && (
                <button
                  type="button"
                  onClick={() => onClear(group.key)}
                  className="min-h-8 border-0 bg-transparent px-1 text-xs font-semibold text-[#2433F5] hover:text-[#1726C4]"
                >
                  Clear
                </button>
              )}
            </div>
            <GroupBody
              group={group}
              shown={shownOptions(group, options[group.key], picked)}
              picked={picked}
              onToggle={(value) => onToggle(group.key, value)}
            />
          </div>
        );
      })}

      {onDateChange && (
        <fieldset className="m-0 mt-4 min-w-0 border-0 border-t border-[#E4E7F2] p-0 pt-4">
          <legend className="float-left mb-2 w-full p-0 text-[13px] font-bold uppercase tracking-[0.06em] text-[#0B1035]">
            Date uploaded
          </legend>
          <div className="clear-both flex flex-col">
            {DATE_CHOICES.map((choice) => (
              <label
                key={choice.value || "any"}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-[#2E3450]"
              >
                <input
                  type="radio"
                  name={`${uid}-date`}
                  checked={date === choice.value}
                  onChange={() => onDateChange(choice.value)}
                  className="h-[18px] w-[18px] shrink-0 accent-[#2433F5]"
                />
                {choice.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
