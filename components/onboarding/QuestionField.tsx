"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Option, Question } from "./questions";

type Value = string | string[];

interface QuestionFieldProps {
  question: Question;
  /** Names the group for screen readers when the question has no label of its own. */
  groupLabel: string;
  singleColumn?: boolean;
  value: Value;
  onChange: (value: Value) => void;
}

const FIELD = "rounded-[10px] border border-[#DDE0E8] bg-white transition-colors hover:border-[#A3A8B8] focus:border-brand-blue focus:outline-none";

export default function QuestionField({ question, groupLabel, singleColumn, value, onChange }: QuestionFieldProps) {
  const { label, options, many, max, placeholder, narrow } = question;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const full = !!max && selected.length >= max;
  const hint = max ? `(up to ${max})` : label ? "" : "Select one";

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  const pick = (option: string) => {
    if (!many) {
      onChange(option);
      close();
    } else {
      onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
    }
  };

  const row = (option: Option, inList: boolean) => {
    const on = selected.includes(option.label);
    return (
      <button
        key={option.label}
        type="button"
        aria-pressed={on}
        disabled={full && !on}
        onClick={() => pick(option.label)}
        className="group flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-md py-1 text-left leading-[1.35] disabled:cursor-not-allowed disabled:text-[#8A8FA3]"
      >
        <span
          aria-hidden="true"
          className={`flex size-5.5 shrink-0 items-center justify-center border transition-colors ${
            many ? "rounded-[5px]" : "rounded-full"
          } ${on ? "border-brand-blue bg-brand-blue" : "border-[#C3C7D3] bg-white group-enabled:group-hover:border-[#777C91]"}`}
        >
          <Check className="size-3.5 text-white" strokeWidth={3} />
        </span>
        <span className={inList ? "flex flex-1 items-center justify-between gap-3" : "flex flex-col"}>
          <span className="font-medium">{option.label}</span>
          {option.note && (
            <span className={`text-[13px] text-[#5B6075] ${inList ? "max-w-1/2 text-right" : ""}`}>{option.note}</span>
          )}
        </span>
      </button>
    );
  };

  const needle = search.trim().toLowerCase();
  const matches = options.filter((option) => `${option.label} ${option.note ?? ""}`.toLowerCase().includes(needle));

  return (
    <div className="flex flex-col gap-2">
      {(label || hint) && (
        <div className="flex items-baseline gap-1.5 text-sm">
          {label && <span className="font-semibold">{label}</span>}
          {hint && <span className="text-[#5B6075]">{hint}</span>}
        </div>
      )}

      {!placeholder ? (
        <div
          role="group"
          aria-label={groupLabel}
          className={`grid gap-x-4 ${
            singleColumn
              ? "grid-cols-1"
              : narrow
                ? "grid-cols-[repeat(auto-fill,minmax(min(160px,100%),1fr))]"
                : "grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))]"
          }`}
        >
          {options.map((option) => row(option, false))}
        </div>
      ) : (
        <div className="relative" onKeyDown={(event) => event.key === "Escape" && close()}>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${label}: ${selected.join(", ") || placeholder}`}
            onClick={() => (open ? close() : setOpen(true))}
            className={`${FIELD} flex h-12.5 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left`}
          >
            <span className={`min-w-0 truncate ${selected.length ? "" : "text-[#6B7085]"}`}>
              {selected.join(", ") || placeholder}
            </span>
            <ChevronDown aria-hidden="true" className="size-4.5 shrink-0 text-[#5B6075]" strokeWidth={1.6} />
          </button>
          {open && (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close list"
                onClick={close}
                className="fixed inset-0 z-10 cursor-default max-sm:bg-[#11132B]/40"
              />
              <div className="absolute inset-x-0 top-[calc(100%+6px)] z-20 flex max-h-80 flex-col overflow-hidden rounded-xl border border-[#DDE0E8] bg-white shadow-[0_12px_32px_rgba(17,19,43,0.12)] max-sm:fixed max-sm:top-auto max-sm:bottom-0 max-sm:max-h-[70vh] max-sm:rounded-b-none max-sm:rounded-t-2xl">
                <div className="flex items-center justify-between pt-2 pr-2 pl-5 sm:hidden">
                  <span className="font-semibold">{label}</span>
                  <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-[11px] px-3 font-medium hover:bg-[#F4F5F7]">
                    Close
                  </button>
                </div>
                {options.length > 10 && (
                  <div className="px-3 pt-2.5 pb-1.5">
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Type to search"
                      aria-label="Type to search"
                      className={`${FIELD} h-11 w-full px-3.5`}
                    />
                  </div>
                )}
                <div className="flex flex-col overflow-y-auto overscroll-contain px-4 pt-1 pb-2.5">
                  {matches.map((option) => row(option, true))}
                  {matches.length === 0 && (
                    <p className="py-3 text-[15px] text-[#5B6075]">No match. Try a shorter word.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
