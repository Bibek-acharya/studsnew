"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { budgetText, canSkip, isComplete, MAX_BUDGET, rupees, type Question, type Step } from "./steps";

const MIN_BUDGET = 40;
const LABEL = "text-[15px] leading-[22px] text-[#5b6472]";
export const CTA = "rounded-[10px] bg-brand-blue text-base font-bold text-white hover:bg-brand-hover disabled:bg-[#e5e7eb] disabled:text-[#5b6472]";

export const Picture = ({ name, className }: { name: string; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a local SVG gains nothing from the image optimizer
  <img src={`/college-recommender/${name}.svg`} alt="" className={`block w-full object-contain ${className}`} />
);

/** The bar over the questions and the loading screen, in place of the site's header. */
export function FocusHeader({ action, onAction, onHome }: { action: string; onAction: () => void; onHome: () => void }) {
  return (
    <header className="flex h-15 shrink-0 items-center justify-between border-b border-[#e9ebef] bg-white px-4 sm:px-6 lg:h-16 lg:px-8">
      <button type="button" onClick={onHome} aria-label="StudSphere, back to the start">
        {/* eslint-disable-next-line @next/next/no-img-element -- same file as the site header */}
        <img src="/studsphere.png" alt="" className="h-8 w-35 object-contain object-left" />
      </button>
      <button type="button" onClick={onAction} className="-mr-3 min-h-11 rounded-lg px-3 text-[15px] font-semibold text-[#374151] hover:bg-[#f3f4f6]">
        {action}
      </button>
    </header>
  );
}

const COLUMNS = { 1: "grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" };

function Options({ question, chosen, onChange }: {
  question: Pick<Question, "options" | "max" | "short" | "columns">;
  chosen: string | string[];
  onChange: (value: string | string[]) => void;
}) {
  const { options = [], max, short } = question;
  const many = Array.isArray(chosen);
  const pick = (value: string) => {
    if (!many) onChange(value);
    else if (chosen.includes(value)) onChange(chosen.filter((v) => v !== value));
    else if (max && chosen.length >= max) toast(`Pick up to ${max}. Remove one first.`);
    else onChange([...chosen, value]);
  };
  return (
    <div className={`grid gap-x-8 ${short ? "grid-cols-2" : ""} ${COLUMNS[question.columns ?? 1]}`}>
      {options.map(({ value, label, note }) => {
        const on = many ? chosen.includes(value) : chosen === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => pick(value)}
            className={`group flex min-h-12 items-center gap-3 rounded-lg py-1 text-left text-base leading-[1.3] text-[#111827] sm:text-[17px] lg:min-h-11 ${on ? "font-semibold" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] ${
                on ? `border-brand-blue ${many ? "bg-brand-blue" : "bg-white"}` : "border-[#aab2c0] bg-white group-hover:border-brand-blue"
              }`}
            >
              {on && (many
                ? <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                : <span className="h-3 w-3 rounded-full bg-brand-blue" />)}
            </span>
            <span className="min-w-0">
              {label}
              {note && <span className="block text-[13px] font-normal leading-[17px] text-[#5b6472]">{note}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Gpa({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const tooHigh = Number(value) > 4;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <label htmlFor="gpa" className={LABEL}>{label}</label>
      <span className={`flex h-[50px] w-33 items-center border-b-2 pr-0.5 ${tooHigh ? "border-[#b42318]" : "border-[#aab2c0] focus-within:border-brand-blue"}`}>
        <input
          id="gpa"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="3.20"
          value={value}
          onChange={({ target }) => {
            const next = target.value.replace(",", ".");
            if (/^\d?(\.\d{0,2})?$/.test(next)) onChange(next);
          }}
          aria-invalid={tooHigh}
          aria-describedby="gpa-error"
          className="h-12 min-w-0 flex-1 bg-transparent pl-0.5 pr-2 text-[22px] font-semibold text-[#111827] outline-none"
        />
        <span className="whitespace-nowrap text-base text-[#5b6472]">/ 4.0</span>
      </span>
      <span id="gpa-error" role="status" className="text-sm font-medium text-[#b42318]">{tooHigh && "GPA goes up to 4.0"}</span>
    </div>
  );
}

function Budget({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div>
      <output className="block text-[34px] font-bold leading-[44px] tracking-[-0.02em] text-brand-blue">{budgetText(value)}</output>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={budgetText(value)}
        min={MIN_BUDGET}
        max={MAX_BUDGET}
        step={10}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="my-2 h-8 w-full cursor-pointer accent-brand-blue"
      />
      <div className="flex justify-between text-sm text-[#5b6472]">
        <span>{rupees(MIN_BUDGET)}</span>
        <span>{budgetText(MAX_BUDGET)}</span>
      </div>
    </div>
  );
}

export default function Wizard<A extends { gpa: string }>({
  steps, answers, index, finish, editing, onAnswer, onStep, onDone,
}: {
  steps: Step<A>[];
  answers: A;
  index: number;
  /** The text of the last button. */
  finish: string;
  /** Changing one answer from the results, not walking through them all. */
  editing: boolean;
  onAnswer: <K extends keyof A>(id: K, value: A[K]) => void;
  onStep: (index: number) => void;
  onDone: () => void;
}) {
  const step = steps[index];
  const last = index === steps.length - 1;
  const ready = isComplete(step, answers);
  const only = step.questions.length === 1;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A new question starts at the top, for the eyes and for a screen reader.
  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step.name]);

  const next = () => {
    if (!editing) return last ? onDone() : onStep(index + 1);
    // One changed answer can clear later ones.
    const open = steps.findIndex((s) => !isComplete(s, answers));
    return open < 0 ? onDone() : onStep(open);
  };
  const labelFor = ({ id, label }: Question<A>) =>
    only && id !== "like" && !Array.isArray(answers[id]) ? "Select one" : label;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) next();
      }}
      className="flex flex-1 flex-col gap-5 px-4 pb-3.5 pt-4 text-[#111827] sm:px-5 sm:py-5 lg:py-6"
    >
      <div className="flex flex-1 justify-center lg:items-center">
        <div className="grid w-full max-w-[1280px] grid-rows-[auto_minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,560px)_minmax(0,640px)] lg:grid-rows-none lg:items-center lg:gap-20">
          <Picture name={step.picture} className="h-[150px] sm:h-60 lg:h-[min(400px,calc(100vh-260px))]" />
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            <h1 ref={headingRef} tabIndex={-1} className="text-[25px] font-medium leading-[1.25] tracking-[-0.02em] outline-none lg:text-[clamp(25px,2.4vw,32px)]">
              <span className="block text-[#6b7280]">{step.lead}</span>
              <span className="block">{step.title}</span>
            </h1>
            <div className="flex flex-col gap-[22px]">
              {step.questions.map((question) => {
                const { id, kind } = question;
                const label = labelFor(question);
                const set = (value: string | string[] | number) => onAnswer(id, value as A[typeof id]);
                if (kind === "gpa") return <Gpa key={id} label={label} value={answers.gpa} onChange={set} />;
                return (
                  <div key={id} role="group" aria-label={label} className="flex flex-col gap-2">
                    <h2 className={LABEL}>{label}</h2>
                    {kind === "options" && <Options question={question} chosen={answers[id] as string | string[]} onChange={set} />}
                    {kind === "budget" && <Budget label={label} value={Number(answers[id])} onChange={set} />}
                    {kind === "select" && (
                      <select
                        aria-label={label}
                        value={String(answers[id])}
                        onChange={(event) => set(event.target.value)}
                        disabled={question.options?.length === 1}
                        className="h-12 w-full border-b-2 border-[#aab2c0] bg-white px-0.5 text-[17px] focus:border-brand-blue disabled:text-[#5b6472]"
                      >
                        {question.options?.map(({ value, label: text }) => <option key={value} value={value}>{text}</option>)}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="sticky bottom-0 mt-auto flex flex-row-reverse items-center justify-between gap-2.5 bg-white py-3 lg:static lg:mt-1 lg:flex-row lg:justify-start lg:py-0">
              <button
                type="submit"
                disabled={!ready}
                className={`min-h-12 min-w-32 rounded-[11px] border px-6 text-base font-semibold ${
                  !ready
                    ? "border-[#e5e7eb] bg-[#e5e7eb] text-[#5b6472]"
                    : canSkip(step, answers) && !last && !editing
                      ? "border-brand-blue bg-white text-brand-blue hover:bg-[#f3f4ff]"
                      : "border-brand-blue bg-brand-blue text-white hover:bg-brand-hover"
                }`}
              >
                {editing ? "Update results" : last ? finish : canSkip(step, answers) ? "Skip" : "Continue"}
              </button>
              {index > 0 && !editing && (
                <button type="button" onClick={() => onStep(index - 1)} className="flex min-h-12 items-center gap-1.5 rounded-md pl-2.5 pr-3.5 text-base font-medium text-[#4b5563] hover:bg-[#f3f4f6]">
                  <ArrowLeft aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  Back
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {!editing && (
        <div role="img" aria-label={`Question ${index + 1} of ${steps.length}`} className="flex min-h-3 items-center justify-center gap-1.5">
          {steps.map((s, i) => (
            <span key={s.name} className={`h-1.5 rounded-full ${i === index ? "w-[22px] bg-brand-blue" : "w-1.5 bg-[#c3c7d0]"}`} />
          ))}
        </div>
      )}
    </form>
  );
}
