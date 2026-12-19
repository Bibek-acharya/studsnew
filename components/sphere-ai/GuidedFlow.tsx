"use client";

import React, { useState } from "react";

export type GuidedFlowStep = {
  key: "level" | "course" | "district";
  options: string[];
};

type Answers = Partial<Record<GuidedFlowStep["key"], string>>;

const STEP_LABELS: Record<GuidedFlowStep["key"], string> = {
  level: "Your level",
  course: "Course",
  district: "District",
};

interface GuidedFlowProps {
  steps: GuidedFlowStep[];
  /** Called once every step has an answer. */
  onComplete: (answers: Record<GuidedFlowStep["key"], string>) => void;
  onSkip: () => void;
}

/**
 * The chip questions a starter card opens instead of sending its prompt.
 * Picking the last answer sends the composed question; Skip leaves the flow.
 */
const GuidedFlow: React.FC<GuidedFlowProps> = ({
  steps,
  onComplete,
  onSkip,
}) => {
  const [answers, setAnswers] = useState<Answers>({});

  const select = (step: GuidedFlowStep, option: string) => {
    const next: Answers = { ...answers, [step.key]: option };
    setAnswers(next);
    const complete = steps.every((s) => next[s.key]);
    if (complete) {
      onComplete(next as Record<GuidedFlowStep["key"], string>);
    }
  };

  return (
    <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-5 text-left">
      <div className="flex flex-col gap-4">
        {steps.map((step) => (
          <div key={step.key}>
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400">
              {STEP_LABELS[step.key]}
            </div>
            <div className="flex flex-wrap gap-2">
              {step.options.map((option) => {
                const selected = answers[step.key] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => select(step, option)}
                    className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                      selected
                        ? "border-brand-blue bg-brand-blue text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-800"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onSkip}
          className="text-[12px] font-medium text-slate-400 transition-colors hover:text-slate-600"
        >
          Skip
        </button>
      </div>
    </div>
  );
};

export default GuidedFlow;
