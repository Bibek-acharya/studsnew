"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Download, Lightbulb, RotateCcw } from "lucide-react";
import RichText from "@/components/RichText";
import { formatClock, sectionsOf } from "@/lib/mockTestAttempt";
import { printNode } from "@/lib/printNode";
import type {
  MockTestAttemptResult,
  PublicMockTestDetail,
} from "@/services/mockTestsApi";
import { CARD, HERO, HERO_TILE, PRIMARY } from "./examStyles";
import { reviewAnswers } from "./reviewAnswers";

interface MockTestResultViewProps {
  test: PublicMockTestDetail;
  result: MockTestAttemptResult;
  onRetake: () => void;
  /** Known only right after the test; a past attempt does not record it. */
  secondsUsed?: number;
}

type Verdict = "Correct" | "Wrong" | "Skipped";

const TONES: Record<Verdict, { chip: string; border: string; head: string }> = {
  Correct: { chip: "bg-[#E7F6EC] text-[#15803D]", border: "border-[#CBEBD6]", head: "bg-[#F7FCF9]" },
  Wrong: { chip: "bg-[#FDECEC] text-[#B91C1C]", border: "border-[#F3C6C6]", head: "bg-[#FEF8F8]" },
  Skipped: { chip: "bg-[#F3F5FB] text-[#5B6178]", border: "border-[#E4E7F2]", head: "bg-[#FBFBFE]" },
};

const FILTERS: { label: string; verdict: Verdict | null }[] = [
  { label: "All", verdict: null },
  { label: "Correct", verdict: "Correct" },
  { label: "Wrong", verdict: "Wrong" },
  { label: "Unanswered", verdict: "Skipped" },
];

const CHIP = "rounded-[9px] px-[13px] py-2 text-[13.5px] font-semibold break-words";
const HERO_LINK =
  "inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-[10px] border border-white/50 bg-transparent px-5 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-white/12 hover:text-white";

/**
 * Scored view with a per-question review.
 *
 * The submit response is the only payload that carries the answer key, and only
 * for the questions that were answered: a skipped one is listed without its
 * answer. Nothing here reconstructs a correct answer the server did not send,
 * which is why an old attempt (stored before those fields existed) shows the
 * verdict alone.
 */
export default function MockTestResultView({
  test,
  result,
  onRetake,
  secondsUsed,
}: MockTestResultViewProps) {
  const [filter, setFilter] = useState<Verdict | null>(null);
  const report = useRef<HTMLDivElement>(null);

  const graded = new Map(result.results.map((item) => [item.question_id, item]));
  const total = result.total_questions ?? test.questions.length;
  const answered = result.results.length;
  const percentage = Number.isFinite(result.score_percent) ? Math.round(result.score_percent) : 0;
  const correct = result.score;
  const wrong = Math.max(0, answered - correct);
  const skipped = Math.max(0, total - answered);

  const rows = test.questions.map((question, index) => {
    const item = graded.get(question.id);
    const verdict: Verdict = !item ? "Skipped" : item.is_correct ? "Correct" : "Wrong";
    return { question, index, item, verdict };
  });
  const shown = filter ? rows.filter((row) => row.verdict === filter) : rows;

  const sections = sectionsOf(test.questions).map(({ name, indexes }) => {
    const right = indexes.filter((index) => rows[index].verdict === "Correct").length;
    return { name, right, count: indexes.length, percent: Math.round((right / indexes.length) * 100) };
  });
  // A topic is strong only when every one of its questions was right.
  const topics = [...new Set(test.questions.map(({ topic }) => topic).filter(Boolean))];
  const weak = topics.filter((topic) => rows.some((row) => row.question.topic === topic && row.verdict !== "Correct"));
  const strong = topics.filter((topic) => !weak.includes(topic));

  const tiles: [string, string][] = [
    ["Marks scored", `${correct} / ${total}`],
    ["Accuracy", answered ? `${Math.round((correct / answered) * 100)}%` : "0%"],
    ...(result.rank_today ? [["Rank today", `#${result.rank_today} of ${result.ranked_today}`] as [string, string]] : []),
    ...(secondsUsed !== undefined ? [["Time used", formatClock(secondsUsed)] as [string, string]] : []),
  ];
  const counts: [string, string | number, string][] = [
    ["Correct", correct, "text-[#15803D]"],
    ["Wrong", wrong, "text-[#B91C1C]"],
    ["Unanswered", skipped, "text-[#5B6178]"],
    ...(test.average_percent !== undefined
      ? [["Average score", `${test.average_percent}%`, "text-[#0B1035]"] as [string, string, string]]
      : []),
  ];

  return (
    <div ref={report} className="flex flex-col gap-[22px] text-[#0B1035] [print-color-adjust:exact]">
      <section aria-label="Your result" className={`flex flex-wrap items-center gap-[18px] sm:gap-[26px] ${HERO}`}>
        <div
          className="flex size-[118px] shrink-0 items-center justify-center rounded-full sm:size-[150px]"
          style={{ background: `conic-gradient(#fff ${percentage}%, rgba(255,255,255,.22) 0)` }}
        >
          <span className="flex size-[92px] flex-col items-center justify-center gap-px rounded-full bg-[#0A0AD8] sm:size-[118px]">
            <span className="text-[27px] font-extrabold leading-none sm:text-[34px]">{percentage}%</span>
            <span className="text-xs text-[#D5D5FF]">score</span>
          </span>
        </div>
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5">
          <span className="text-sm text-[#D5D5FF]">{test.title}</span>
          <h2 className="m-0 text-[22px] font-extrabold tracking-[-0.4px] text-white sm:text-[30px] sm:tracking-[-0.6px]">
            {percentage >= 80 ? "Strong attempt" : percentage >= 50 ? "Good, with gaps" : "Needs more practice"}
          </h2>
          <span className="text-[15px] text-[#D5D5FF]">
            {correct} correct · {wrong} wrong · {skipped} unanswered.
          </span>
          <div className="mt-1 flex flex-wrap gap-2.5 print:hidden">
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex h-[46px] cursor-pointer items-center gap-2 rounded-[10px] border-0 bg-white px-5 text-[15px] font-bold text-brand-blue transition-colors hover:bg-[#EEF0FF]"
            >
              <RotateCcw className="size-[17px]" aria-hidden="true" />
              Retake test
            </button>
            <button type="button" onClick={() => report.current && printNode(report.current)} className={HERO_LINK}>
              <Download className="size-[17px]" aria-hidden="true" />
              Download report
            </button>
            <Link href="/study-resources/mock-test" className={HERO_LINK}>
              More tests
            </Link>
          </div>
        </div>
        <dl className="m-0 grid w-full grid-cols-2 gap-3 sm:w-auto sm:min-w-[300px]">
          {tiles.map(([label, value]) => (
            <div key={label} className={HERO_TILE}>
              <dt className="order-2 text-xs text-[#D5D5FF]">{label}</dt>
              <dd className="m-0 text-[21px] font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <dl className="m-0 flex flex-wrap gap-3.5">
        {counts.map(([label, value, ink]) => (
          <div key={label} className="flex min-w-0 flex-[1_1_120px] flex-col gap-[3px] rounded-xl border border-[#E8EAF4] bg-white px-4 py-3.5">
            <dt className="text-[12.5px] text-[#5B6178]">{label}</dt>
            <dd className={`m-0 text-[21px] font-extrabold ${ink}`}>{value}</dd>
          </div>
        ))}
      </dl>

      {answered > 0 && topics.length > 0 && (
        <div className="flex flex-wrap items-start gap-5">
          {sections.length > 0 && (
            <section className={`flex min-w-0 flex-[1_1_100%] flex-col gap-4 lg:flex-[1_1_440px] ${CARD}`}>
              <h3 className="m-0 text-lg font-bold">Section by section</h3>
              {sections.map(({ name, right, count, percent }) => (
                <div key={name} className="flex flex-col gap-[7px]">
                  <div className="flex items-baseline justify-between gap-2.5">
                    <span className="min-w-0 break-words text-[15px] font-bold">{name}</span>
                    <span className="shrink-0 text-[13.5px] text-[#5B6178]">
                      {right} of {count} correct · {percent}%
                    </span>
                  </div>
                  <div aria-hidden="true" className="h-[9px] overflow-hidden rounded-full bg-[#EEF0F6]">
                    <div
                      className={`h-full ${percent >= 70 ? "bg-[#15803D]" : percent >= 40 ? "bg-[#F59E0B]" : "bg-[#DC2626]"}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}
          <section className={`flex min-w-0 flex-[1_1_100%] flex-col gap-3.5 lg:flex-[1_1_320px] ${CARD}`}>
            <h3 className="m-0 text-lg font-bold">Topics to revise</h3>
            {weak.length > 0 ? (
              <TopicChips topics={weak} tone={TONES.Wrong.chip} />
            ) : (
              <p className="m-0 text-sm text-[#5B6178]">Nothing to flag. You answered every topic correctly.</p>
            )}
            {strong.length > 0 && (
              <>
                <div className="h-px bg-[#EFF1F7]" />
                <h4 className="m-0 text-[15px] font-bold">Strong topics</h4>
                <TopicChips topics={strong} tone={TONES.Correct.chip} />
              </>
            )}
            {weak.length > 0 && (
              <Link
                href="/study-resources/study-notes"
                className={`mt-1 h-[46px] rounded-[10px] text-[15px] no-underline hover:text-white print:hidden ${PRIMARY}`}
              >
                <BookOpen className="size-[17px]" aria-hidden="true" />
                Find study notes
              </Link>
            )}
          </section>
        </div>
      )}

      <section aria-label="Answer review" className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="m-0 min-w-[180px] flex-1 text-lg font-bold">Answer review</h3>
          <div className="flex flex-wrap gap-2 print:hidden">
            {FILTERS.map(({ label, verdict }) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === verdict}
                onClick={() => setFilter(verdict)}
                className={`h-9 cursor-pointer rounded-full border px-[15px] text-[13.5px] font-semibold ${
                  filter === verdict ? "border-brand-blue bg-brand-blue text-white" : "border-[#D9DCE8] bg-white text-[#2E3450]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="m-0 p-[30px] text-center text-sm text-[#5B6178]">No questions in this group.</p>}
        <div className="flex flex-col gap-3">
          {shown.map(({ question, index, item, verdict }) => {
            const tone = TONES[verdict];
            return (
              <article key={question.id} className={`overflow-hidden rounded-xl border ${tone.border}`}>
                <div className={`flex items-start gap-3 px-4 py-3.5 sm:px-[18px] ${tone.head}`}>
                  <span className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${tone.chip}`}>
                    {index + 1}
                  </span>
                  <p className="m-0 min-w-0 flex-1 whitespace-pre-line break-words pt-0.5 text-[15.5px] font-semibold leading-normal">
                    {question.question_text}
                  </p>
                  <span className={`inline-flex h-[26px] shrink-0 items-center rounded-full px-[11px] text-xs font-bold ${tone.chip}`}>
                    {verdict}
                  </span>
                </div>
                <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-[18px]">
                  <div className="flex flex-wrap gap-2.5">
                    {!item && <span className={`${CHIP} ${tone.chip}`}>Your answer: Not answered</span>}
                    {reviewAnswers(question, item).map((row) => (
                      <span key={row.key} className={`${CHIP} ${TONES[row.tone === "correct" ? "Correct" : "Wrong"].chip}`}>
                        {row.label}: {row.optionText}
                      </span>
                    ))}
                    {question.topic && <span className={`${CHIP} ${TONES.Skipped.chip}`}>{question.topic}</span>}
                  </div>
                  {item?.explanation?.trim() && (
                    <div className="flex items-start gap-[11px] rounded-[10px] border border-[#EFF1F7] bg-[#FBFBFE] px-[15px] py-[13px]">
                      <Lightbulb className="mt-0.5 size-[17px] shrink-0 text-brand-blue" aria-hidden="true" />
                      <RichText html={item.explanation} variant="sm" className="min-w-0 flex-1 text-[#2E3450]" />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function TopicChips({ topics, tone }: { topics: string[]; tone: string }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {topics.map((topic) => (
        <li key={topic} className={`rounded-full px-[13px] py-1.5 text-[13px] font-semibold ${tone}`}>
          {topic}
        </li>
      ))}
    </ul>
  );
}
