import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Clock3, Infinity as Unlimited, TriangleAlert } from "lucide-react";
import RichText from "@/components/RichText";
import { sectionsOf } from "@/lib/mockTestAttempt";
import type { PublicMockTestDetail } from "@/services/mockTestsApi";
import { CARD, HERO, HERO_TILE, PRIMARY } from "./examStyles";

const SECTION_TINTS = [
  "bg-[#EEF0FF] text-brand-blue",
  "bg-[#E7F6EC] text-[#15803D]",
  "bg-[#FEF3C7] text-[#B45309]",
];

const MARKING = [
  { sign: "✓", label: "Correct answer", marks: "+1", tint: "bg-[#E7F6EC]", ink: "text-[#15803D]" },
  { sign: "✕", label: "Wrong answer", marks: "0", tint: "bg-[#FDECEC]", ink: "text-[#B91C1C]" },
  { sign: "–", label: "Not answered", marks: "0", tint: "bg-[#F3F5FB]", ink: "text-[#5B6178]" },
];

interface MockTestIntroProps {
  test: PublicMockTestDetail;
  agreed: boolean;
  onAgree: (agreed: boolean) => void;
  onStart: () => void;
  /** An attempt left part way: "12:40 left", or "Self-paced". Null when there is none. */
  resumeNote: string | null;
}

export default function MockTestIntro({ test, agreed, onAgree, onStart, resumeNote }: MockTestIntroProps) {
  const count = test.questions.length;
  const minutes = Number(test.duration_minutes) || 0;
  const sections = sectionsOf(test.questions);
  const tags = [test.board, test.level, test.faculty].filter(Boolean);
  const resuming = resumeNote !== null;

  const rules: ReactNode[] = [
    minutes > 0 ? (
      <>
        The timer starts the moment you press <strong>Start test</strong> and does not pause.
      </>
    ) : (
      "This test is self-paced, so there is no timer."
    ),
    "Every question carries 1 mark; a wrong answer loses nothing.",
    "You can move between questions freely and change an answer until you submit.",
    "Mark a question for review to come back to it; marked answers still count.",
    "Your answers are saved on this device as you go, so a dropped connection will not lose your work.",
    ...(minutes > 0 ? ["The test submits itself when the timer runs out."] : []),
    "You need to be logged in to submit and see your score.",
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-[22px] px-3.5 pb-8 pt-4 sm:px-6 sm:pb-[60px] sm:pt-[30px]">
      <div className={`flex flex-wrap items-center gap-4 sm:gap-[22px] ${HERO}`}>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {(tags.length ? tags : [test.course, test.year].filter(Boolean)).map((tag) => (
              <span key={tag} className="inline-flex h-[26px] items-center rounded-full bg-white/20 px-[11px] text-xs font-bold">
                {tag}
              </span>
            ))}
            {test.difficulty && (
              <span className="inline-flex h-[26px] items-center rounded-full bg-white px-[11px] text-xs font-bold text-brand-blue">
                {test.difficulty}
              </span>
            )}
          </div>
          <h1 className="m-0 text-[23px] font-extrabold leading-[1.2] tracking-[-0.4px] text-white sm:text-[33px] sm:tracking-[-0.7px]">
            {test.title}
          </h1>
          {test.attempts > 0 && (
            <span className="text-[15px] text-[#D5D5FF]">
              Attempted {test.attempts.toLocaleString("en-IN")} {test.attempts === 1 ? "time" : "times"} · average score{" "}
              {test.average_percent ?? 0}%
            </span>
          )}
        </div>
        <dl className="m-0 grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-[330px] sm:gap-3">
          {[
            ["Questions", count],
            ["Minutes", minutes || "No limit"],
            ["Marks", test.total_marks || count],
          ].map(([label, value]) => (
            <div key={label} className={HERO_TILE}>
              <dt className="order-2 text-xs text-[#D5D5FF]">{label}</dt>
              <dd className="m-0 text-[23px] font-extrabold max-sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_100%] flex-col gap-5 lg:flex-[1_1_520px]">
          {test.description?.trim() && (
            <section className={`flex flex-col gap-3.5 ${CARD}`}>
              <h2 className="m-0 text-lg font-bold">About this test</h2>
              <RichText html={test.description} variant="sm" />
            </section>
          )}

          {sections.length > 0 && (
            <section className={`flex flex-col gap-3.5 ${CARD}`}>
              <h2 className="m-0 text-lg font-bold">Sections</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                {sections.map(({ name, indexes }, index) => (
                  <div key={name} className="flex min-w-0 flex-col gap-[7px] rounded-xl border border-[#E8EAF4] p-4">
                    <span
                      aria-hidden="true"
                      className={`flex size-[38px] items-center justify-center rounded-[11px] text-[13px] font-extrabold ${SECTION_TINTS[index % SECTION_TINTS.length]}`}
                    >
                      {name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="break-words text-[15.5px] font-bold">{name}</span>
                    <span className="text-[13px] text-[#5B6178]">
                      {indexes.length} {indexes.length === 1 ? "question" : "questions"}
                      {minutes > 0 && ` · about ${Math.max(1, Math.round((indexes.length / count) * minutes))} min`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className={`flex flex-col gap-3.5 ${CARD}`}>
            <h2 className="m-0 text-lg font-bold">Before you begin</h2>
            <ul className="m-0 flex list-none flex-col gap-[11px] p-0">
              {rules.map((rule, index) => (
                <li key={index} className="flex items-start gap-[11px]">
                  <span className="mt-px flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] text-brand-blue">
                    <Check className="size-[13px]" strokeWidth={2.6} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-[14.5px] leading-[1.65] text-[#2E3450]">{rule}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex w-full flex-col gap-4 lg:w-[330px]">
          <section className={`flex flex-col gap-3.5 ${CARD}`}>
            <h2 className="m-0 text-[17px] font-bold">Marking scheme</h2>
            {MARKING.map((row) => (
              <div key={row.label} className="flex items-center gap-2.5 text-sm">
                <span
                  aria-hidden="true"
                  className={`flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-[13px] font-extrabold ${row.tint} ${row.ink}`}
                >
                  {row.sign}
                </span>
                <span className="min-w-0 flex-1 text-[#2E3450]">{row.label}</span>
                <span className={`font-bold ${row.ink}`}>{row.marks}</span>
              </div>
            ))}
            <div className="h-px bg-[#EFF1F7]" />
            <p className="m-0 flex items-center gap-2.5 text-[13.5px] text-[#5B6178]">
              <TriangleAlert className="size-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              There is no negative marking, so answer every question, even when you are unsure.
            </p>
          </section>

          <section className="flex flex-col gap-3 rounded-[14px] border border-[#CFE0FF] bg-[#F4F8FF] p-5">
            <div className="flex items-center gap-[11px]">
              <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[11px] bg-white text-brand-blue">
                {resuming ? (
                  <Clock3 className="size-[19px]" aria-hidden="true" />
                ) : (
                  <Unlimited className="size-[19px]" aria-hidden="true" />
                )}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="text-[15px] font-bold">{resuming ? "Test in progress" : "Unlimited attempts"}</span>
                <span className="text-[13px] tabular-nums text-[#5B6178]">
                  {resumeNote ?? "Take this test as many times as you like."}
                </span>
              </div>
            </div>
            {count === 0 ? (
              <p className="m-0 text-sm text-[#5B6178]">This test has no questions yet. Please check back later.</p>
            ) : (
              <>
                {!resuming && (
                  <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-[1.55] text-[#2E3450]">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(event) => onAgree(event.target.checked)}
                      className="mt-px size-[18px] shrink-0 accent-brand-blue"
                    />
                    I have read the instructions and I am ready to start.
                  </label>
                )}
                <button
                  type="button"
                  onClick={onStart}
                  disabled={!resuming && !agreed}
                  className={`h-[52px] rounded-[11px] text-base ${PRIMARY}`}
                >
                  <Clock3 className="size-[18px]" aria-hidden="true" />
                  {resuming ? "Resume test" : "Start test"}
                </button>
              </>
            )}
            <Link
              href="/study-resources/mock-test"
              className="text-center text-[13.5px] font-semibold text-[#5B6178] no-underline hover:underline"
            >
              Back to all mock tests
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
