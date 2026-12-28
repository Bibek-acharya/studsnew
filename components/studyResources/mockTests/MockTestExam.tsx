"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock3, LayoutGrid, Loader2, LogIn, Send, TriangleAlert } from "lucide-react";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { formatClock, sectionsOf, type MockTestAttemptDraft } from "@/lib/mockTestAttempt";
import type { PublicMockTestDetail } from "@/services/mockTestsApi";
import MockTestQuestionCard from "./MockTestQuestionCard";
import { PRIMARY, SECONDARY } from "./examStyles";

interface MockTestExamProps {
  test: PublicMockTestDetail;
  attempt: MockTestAttemptDraft;
  onChange: (change: Partial<MockTestAttemptDraft>) => void;
  /** Null for a self-paced test. */
  secondsLeft: number | null;
  /** Where to log in when that is what stands between the student and a score. */
  loginHref: string | null;
  submitting: boolean;
  submitError: string | null;
  onSubmit: () => void;
  onExit: () => void;
  onRestart: () => void;
}

const dialogButton = "h-12 flex-1 rounded-[10px] text-[15px]";

function DialogHead({ id, title, icon, tint, children }: { id: string; title: string; icon: ReactNode; tint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-[13px] pt-1.5 text-center">
      <span className={`flex size-[60px] items-center justify-center rounded-full ${tint}`}>{icon}</span>
      <h2 id={id} className="m-0 text-xl font-bold">
        {title}
      </h2>
      <p className="m-0 text-[14.5px] leading-[1.6] text-[#5B6178]">{children}</p>
    </div>
  );
}

export default function MockTestExam({
  test,
  attempt,
  onChange,
  secondsLeft,
  loginHref,
  submitting,
  submitError,
  onSubmit,
  onExit,
  onRestart,
}: MockTestExamProps) {
  const [dialog, setDialog] = useState<"submit" | "exit" | null>(null);

  const { questions } = test;
  const total = questions.length;
  const current = Math.min(attempt.current, total - 1);
  const question = questions[current];
  const isAnswered = (index: number) => Boolean(attempt.answers[questions[index].id]);
  const isFlagged = (index: number) => Boolean(attempt.flagged[questions[index].id]);

  const answered = questions.filter((_, index) => isAnswered(index)).length;
  const flagged = questions.filter((_, index) => isFlagged(index)).length;
  const blank = total - answered;
  const firstBlank = questions.findIndex((_, index) => !isAnswered(index));
  const sections = sectionsOf(questions);
  const timeUp = secondsLeft !== null && secondsLeft <= 0;
  const last = current === total - 1;

  const goTo = (index: number) => onChange({ current: index });
  const select = (optionId: number) => onChange({ answers: { ...attempt.answers, [question.id]: optionId } });
  const clear = () => {
    const answers = { ...attempt.answers };
    delete answers[question.id];
    onChange({ answers });
  };
  const toggleFlag = () => onChange({ flagged: { ...attempt.flagged, [question.id]: !attempt.flagged[question.id] } });

  const submitAction = loginHref ? (
    <Link href={loginHref} className={`${dialogButton} no-underline ${PRIMARY}`}>
      <LogIn className="size-4" aria-hidden="true" />
      Log in to submit
    </Link>
  ) : (
    <button type="button" onClick={onSubmit} disabled={submitting || answered === 0} className={`${dialogButton} ${PRIMARY}`}>
      {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {submitting ? "Submitting..." : "Submit now"}
    </button>
  );
  const errorNote = submitError && (
    <p role="alert" className="m-0 rounded-[10px] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-[13.5px] text-[#B91C1C]">
      {submitError}
    </p>
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[#E8EAF4] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-2.5 px-3.5 py-2.5 sm:px-[22px] sm:py-3">
          <button type="button" onClick={() => setDialog("exit")} className={`h-10 rounded-[10px] px-3.5 text-sm ${SECONDARY}`}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Exit
          </button>
          <div className="flex min-w-[220px] flex-1 flex-col gap-[5px] max-md:order-last max-md:basis-full">
            <div className="flex items-baseline gap-2.5">
              <h1 className="m-0 min-w-0 flex-1 truncate text-sm font-bold">{test.title}</h1>
              <span className="shrink-0 text-[13px] text-[#5B6178]">
                {answered} of {total} answered
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Questions answered"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={answered}
              className="h-[7px] overflow-hidden rounded-full bg-[#EEF0F6]"
            >
              <div className="h-full bg-brand-blue" style={{ width: `${(answered / total) * 100}%` }} />
            </div>
          </div>
          {secondsLeft !== null && (
            <div
              role="timer"
              aria-label="Time left"
              className={`flex h-11 items-center gap-2.5 rounded-[11px] px-4 max-md:ml-auto ${
                secondsLeft <= 120 ? "bg-[#FDECEC] text-[#B91C1C]" : "bg-[#EEF0FF] text-brand-blue"
              }`}
            >
              <Clock3 className="size-[18px]" aria-hidden="true" />
              <div className="flex flex-col leading-[1.1]">
                <span className="text-[10.5px] font-bold tracking-[0.06em]">TIME LEFT</span>
                <span className="text-lg font-extrabold leading-[1.1] tabular-nums">{formatClock(secondsLeft)}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setDialog("submit")}
            className={`h-11 rounded-[11px] px-5 text-[15px] max-md:px-3.5 ${secondsLeft === null ? "max-md:ml-auto" : ""} ${PRIMARY}`}
          >
            <Send className="size-[17px] max-md:hidden" aria-hidden="true" />
            Submit<span className="-ml-1 max-md:sr-only"> test</span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1320px] flex-col items-stretch gap-3.5 p-3.5 sm:p-[22px] lg:flex-row lg:items-start lg:gap-[22px]">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {timeUp && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#F3D08A] bg-[#FEF3C7] px-4 py-3 text-sm font-medium text-[#92400E]">
              <span className="min-w-[200px] flex-1">
                {answered === 0
                  ? "Time is up, and no questions were answered."
                  : loginHref
                    ? "Time is up. Log in to submit what you have answered."
                    : submitting
                      ? "Time is up. Submitting what you have answered."
                      : "Time is up. Submit what you have answered to see your score."}
              </span>
              {answered === 0 ? (
                <button type="button" onClick={onRestart} className={`h-10 rounded-[10px] px-4 text-sm ${PRIMARY}`}>
                  Start again
                </button>
              ) : (
                loginHref && (
                  <Link href={loginHref} className={`h-10 rounded-[10px] px-4 text-sm no-underline ${PRIMARY}`}>
                    Log in to submit
                  </Link>
                )
              )}
            </div>
          )}
          {dialog !== "submit" && errorNote}

          {sections.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sections.map(({ name, indexes }) => {
                const on = indexes.includes(current);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => goTo(indexes[0])}
                    className={`flex h-10 max-w-full cursor-pointer items-center gap-[9px] rounded-full border px-4 text-sm font-semibold ${
                      on ? "border-brand-blue bg-brand-blue text-white" : "border-[#E4E7F2] bg-white text-[#2E3450]"
                    }`}
                  >
                    <span className="truncate">{name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${on ? "bg-white/22" : "bg-[#F1F2F8] text-[#5B6178]"}`}>
                      {indexes.filter(isAnswered).length}/{indexes.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <MockTestQuestionCard
            question={question}
            index={current}
            total={total}
            selectedOptionId={attempt.answers[question.id] ?? null}
            flagged={isFlagged(current)}
            locked={timeUp}
            onSelect={select}
            onClear={clear}
            onToggleFlag={toggleFlag}
            footer={
              <>
                <button
                  type="button"
                  onClick={() => goTo(current - 1)}
                  disabled={current === 0}
                  className={`h-[46px] rounded-[10px] px-[18px] text-[14.5px] ${SECONDARY}`}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => goTo(firstBlank)}
                  disabled={firstBlank === -1}
                  className="ml-auto min-h-11 cursor-pointer border-0 bg-transparent text-[13.5px] font-semibold text-brand-blue enabled:hover:underline disabled:cursor-default disabled:text-[#5B6178] max-sm:order-last max-sm:mx-auto"
                >
                  {firstBlank === -1 ? "All questions answered" : "Jump to first unanswered"}
                </button>
                <button
                  type="button"
                  onClick={() => (last ? setDialog("submit") : goTo(current + 1))}
                  className={`h-[46px] rounded-[10px] px-[22px] text-[15px] max-sm:ml-auto ${PRIMARY}`}
                >
                  {last ? "Finish test" : "Save & next"}
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </>
            }
          />
        </div>

        <aside
          aria-label="Question palette"
          className="no-scrollbar flex flex-col gap-3.5 rounded-2xl border border-[#E8EAF4] bg-white p-5 lg:sticky lg:top-[92px] lg:max-h-[calc(100vh-114px)] lg:w-[300px] lg:shrink-0 lg:overflow-y-auto"
        >
          <div className="flex items-center gap-2.5">
            <LayoutGrid className="size-[18px] text-brand-blue" aria-hidden="true" />
            <h2 className="m-0 flex-1 text-base font-bold">Question palette</h2>
            <span className="text-[13px] font-bold text-[#5B6178]">
              {answered}/{total}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5 text-xs text-[#5B6178]">
            {[
              ["Answered", "border-brand-blue bg-brand-blue"],
              ["Marked", "border-[#F59E0B] bg-[#F59E0B]"],
              ["Not answered", "border-[#CDD2E4] bg-white"],
            ].map(([label, swatch]) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-[11px] rounded border ${swatch}`} />
                {label}
              </span>
            ))}
          </div>
          {(sections.length > 0 ? sections : [{ name: "", indexes: questions.map((_, index) => index) }]).map(({ name, indexes }) => (
            <div key={name} className="flex flex-col gap-[9px]">
              {name && <h3 className="m-0 break-words text-xs font-bold uppercase tracking-[0.05em] text-[#5B6178]">{name}</h3>}
              <div className="grid grid-cols-6 gap-[7px] lg:grid-cols-5 lg:gap-2">
                {indexes.map((index) => {
                  const done = isAnswered(index);
                  const marked = isFlagged(index);
                  const here = index === current;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => goTo(index)}
                      aria-current={here ? "true" : undefined}
                      aria-label={`Question ${index + 1}, ${done ? "answered" : "not answered"}${marked ? ", marked for review" : ""}`}
                      className={`h-[42px] cursor-pointer rounded-[10px] border-[1.5px] text-sm font-bold hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue ${
                        marked ? "bg-[#F59E0B] text-white" : done ? "bg-brand-blue text-white" : "bg-white text-[#5B6178]"
                      } ${
                        here
                          ? "border-[#0B1035] ring-1 ring-[#0B1035]"
                          : marked
                            ? "border-[#F59E0B]"
                            : done
                              ? "border-brand-blue"
                              : "border-[#CDD2E4]"
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <dl className="m-0 flex flex-col gap-[7px] border-t border-[#EFF1F7] pt-3 text-[13.5px] text-[#5B6178]">
            {(
              [
                ["Answered", answered, "text-[#15803D]"],
                ["Marked for review", flagged, "text-[#B45309]"],
                ["Not answered", blank, ""],
              ] as const
            ).map(([label, value, ink]) => (
              <div key={label} className="flex items-center gap-2.5">
                <dt className="flex-1">{label}</dt>
                <dd className={`m-0 font-extrabold ${ink}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={() => setDialog("submit")} className={`h-[46px] shrink-0 rounded-[10px] text-[15px] ${PRIMARY}`}>
            Submit test
          </button>
        </aside>
      </div>

      {dialog === "submit" && (
        <DialogShell titleId="submit-test-title" onClose={() => setDialog(null)} locked={submitting}>
          <DialogHead
            id="submit-test-title"
            title="Submit the test?"
            icon={<Send className="size-7" aria-hidden="true" />}
            tint="bg-[#EEF0FF] text-brand-blue"
          >
            {loginHref
              ? "Log in to get your score and an answer review. Your answers stay saved on this device."
              : "Your score and answer review appear straight away."}
          </DialogHead>
          <dl className="m-0 grid grid-cols-3 gap-2.5">
            {(
              [
                ["Answered", answered, "text-[#15803D]"],
                ["Marked", flagged, "text-[#B45309]"],
                ["Not answered", blank, "text-[#B91C1C]"],
              ] as const
            ).map(([label, value, ink]) => (
              <div key={label} className="flex flex-col items-center gap-0.5 rounded-[11px] border border-[#E8EAF4] p-[13px] text-center">
                <dt className="order-2 text-xs text-[#5B6178]">{label}</dt>
                <dd className={`m-0 text-[22px] font-extrabold ${ink}`}>{value}</dd>
              </div>
            ))}
          </dl>
          {blank > 0 && (
            <p className="m-0 rounded-[10px] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-[13.5px] leading-[1.55] text-[#B91C1C]">
              {answered === 0
                ? "Answer at least one question before you submit."
                : `${blank} ${blank === 1 ? "question is" : "questions are"} still blank. Blank questions score zero, and you cannot change this attempt after submitting.`}
            </p>
          )}
          {errorNote}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setDialog(null)} disabled={submitting} className={`${dialogButton} ${SECONDARY}`}>
              Keep going
            </button>
            {submitAction}
          </div>
        </DialogShell>
      )}

      {dialog === "exit" && (
        <DialogShell titleId="leave-test-title" onClose={() => setDialog(null)}>
          <DialogHead
            id="leave-test-title"
            title="Leave the test?"
            icon={<TriangleAlert className="size-7" aria-hidden="true" />}
            tint="bg-[#FEF3C7] text-[#B45309]"
          >
            {secondsLeft !== null && "The timer keeps running while you are away. "}
            Your answers are saved on this device, so you can come back and finish.
          </DialogHead>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setDialog(null)} className={`${dialogButton} ${SECONDARY}`}>
              Keep going
            </button>
            <button
              type="button"
              onClick={onExit}
              className={`${dialogButton} cursor-pointer border-0 bg-[#B45309] font-bold text-white hover:bg-[#92400E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B45309]`}
            >
              Leave test
            </button>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
