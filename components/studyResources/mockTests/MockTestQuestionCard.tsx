"use client";

import type { ReactNode } from "react";
import { Check, Eraser, Flag } from "lucide-react";
import type { MockTestQuestion } from "@/services/mockTestsApi";
import { SECONDARY } from "./examStyles";
import { OPTION_LABELS } from "./reviewAnswers";

const PILL = "inline-flex h-[26px] items-center rounded-full px-[11px] text-xs font-bold whitespace-nowrap";

interface MockTestQuestionCardProps {
  question: MockTestQuestion;
  index: number;
  total: number;
  selectedOptionId: number | null;
  flagged: boolean;
  /** Time is up: answers can be read but not changed. */
  locked: boolean;
  onSelect: (optionId: number) => void;
  onClear: () => void;
  onToggleFlag: () => void;
  /** Previous and next. */
  footer: ReactNode;
}

export default function MockTestQuestionCard({
  question,
  index,
  total,
  selectedOptionId,
  flagged,
  locked,
  onSelect,
  onClear,
  onToggleFlag,
  footer,
}: MockTestQuestionCardProps) {
  const headingId = `question-${question.id}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-2xl border border-[#E8EAF4] bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#EFF1F7] px-4 py-3.5 sm:px-6 sm:py-5">
        <span className="text-[12.5px] font-extrabold tracking-[0.07em] text-brand-blue">
          QUESTION {index + 1} OF {total}
        </span>
        {question.topic && (
          <>
            <span aria-hidden="true" className="size-1 rounded-full bg-[#C3C8DA]" />
            <span className="text-[13px] text-[#5B6178]">{question.topic}</span>
          </>
        )}
        <span className="ml-auto flex flex-wrap gap-2">
          {flagged && <span className={`${PILL} bg-[#FEF3C7] text-[#B45309]`}>Marked for review</span>}
          <span className={`${PILL} bg-[#E7F6EC] text-[#15803D]`}>1 mark</span>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:gap-5 sm:p-6">
        <h2 id={headingId} className="m-0 whitespace-pre-line text-[17.5px] font-bold leading-normal sm:text-[21px]">
          {question.question_text}
        </h2>

        <fieldset aria-labelledby={headingId} disabled={locked} className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
          {question.options.map((option, optionIndex) => {
            const checked = selectedOptionId === option.id;
            return (
              <label
                key={option.id}
                className={`flex min-h-[52px] items-center gap-3.5 rounded-xl border-[1.5px] px-3.5 py-[11px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-blue sm:min-h-[58px] sm:px-[18px] sm:py-3 ${
                  locked ? "cursor-not-allowed" : "cursor-pointer"
                } ${
                  checked
                    ? "border-brand-blue bg-[#F5F6FF]"
                    : `border-[#E4E7F2] bg-white ${locked ? "" : "hover:border-[#B9C0EC] hover:bg-[#FBFBFF]"}`
                }`}
              >
                <input
                  type="radio"
                  name={headingId}
                  value={option.id}
                  checked={checked}
                  onChange={() => onSelect(option.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                    checked ? "bg-brand-blue text-white" : "bg-[#F1F2F8] text-[#5B6178]"
                  }`}
                >
                  {OPTION_LABELS[optionIndex] ?? optionIndex + 1}
                </span>
                <span className="min-w-0 flex-1 break-words text-[15px] leading-normal sm:text-base">{option.option_text}</span>
                {checked && <Check className="size-[18px] shrink-0 text-brand-blue" strokeWidth={2.6} aria-hidden="true" />}
              </label>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 border-t border-[#EFF1F7] pt-4">
          <button
            type="button"
            onClick={onClear}
            disabled={locked || selectedOptionId === null}
            className={`h-10 rounded-[10px] px-[15px] text-[13.5px] ${SECONDARY}`}
          >
            <Eraser className="size-[15px]" aria-hidden="true" />
            Clear response
          </button>
          <button
            type="button"
            onClick={onToggleFlag}
            aria-pressed={flagged}
            className={`h-10 rounded-[10px] px-[15px] text-[13.5px] ${
              flagged
                ? "inline-flex cursor-pointer items-center justify-center gap-2 border border-[#F3D08A] bg-[#FEF3C7] font-semibold text-[#B45309]"
                : SECONDARY
            }`}
          >
            <Flag className="size-[15px]" aria-hidden="true" />
            {flagged ? "Marked for review" : "Mark for review"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-b-2xl border-t border-[#EFF1F7] bg-[#FBFBFE] px-4 py-[13px] sm:px-6 sm:py-4">
        {footer}
      </div>
    </section>
  );
}
