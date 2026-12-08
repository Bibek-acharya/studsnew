"use client";

import React from "react";
import type { MockTestQuestion } from "@/services/mockTestsApi";

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"] as const;

interface MockTestQuestionCardProps {
  question: MockTestQuestion;
  index: number;
  selectedOptionId: number | null;
  onSelect: (optionId: number) => void;
  /** Marks each question carries; shown beside the number. */
  marks?: number;
}

export default function MockTestQuestionCard({
  question,
  index,
  selectedOptionId,
  onSelect,
  marks = 1,
}: MockTestQuestionCardProps) {
  const name = `question-${question.id}`;

  return (
    <fieldset className="rounded-[18px] border border-[#E4E7F2] bg-white p-5 shadow-[0_18px_45px_-38px_rgba(15,23,42,0.55)] sm:p-6">
      <legend className="sr-only">
        Question {index + 1} of the questions in this test
      </legend>

      <div className="flex flex-wrap items-center gap-2.5">
        <p className="m-0 text-sm font-semibold text-[#5B6178]">
          Question {index + 1}
        </p>
        {question.topic && (
          <span className="rounded-full bg-[#ECEEFF] px-2.5 py-1 text-xs font-semibold text-[#2433F5]">
            {question.topic}
          </span>
        )}
        <span className="ml-auto text-[13px] text-[#5B6178]">
          {marks} {marks === 1 ? "mark" : "marks"}
        </span>
      </div>
      <p className="mt-2 text-lg font-bold leading-relaxed tracking-[-0.02em] text-gray-900">
        {question.question_text}
      </p>

      <div className="mt-5 space-y-2.5">
        {question.options.map((option, optionIndex) => {
          const checked = selectedOptionId === option.id;
          const inputId = `${name}-option-${option.id}`;
          return (
            <label
              key={option.id}
              htmlFor={inputId}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                checked
                  ? "border-[#2433F5] bg-[#ECEEFF] ring-1 ring-[#2433F5]/20"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-[#EEF0F8]"
              }`}
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                value={option.id}
                checked={checked}
                onChange={() => onSelect(option.id)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0000FF]"
              />
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  checked
                    ? "bg-[#2433F5] text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {OPTION_LABELS[optionIndex] ?? optionIndex + 1}
              </span>
              <span className="text-sm leading-6 text-gray-700">
                {option.option_text}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
