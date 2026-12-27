"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Loader2,
  LockKeyhole,
  LogIn,
  Timer,
  Users,
} from "lucide-react";
import RichText from "@/components/RichText";
import { useAuth } from "@/services/AuthContext";
import {
  mockTestsApi,
  type MockTestAnswer,
  type MockTestAttemptResult,
  type PublicMockTestDetail,
} from "@/services/mockTestsApi";
import MockTestQuestionCard from "./MockTestQuestionCard";
import MockTestResultView from "./MockTestResultView";

/** "75:00", "9:05": minutes may pass 59 because a test can run for hours. */
function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

interface MockTestRunnerProps {
  testId: number;
  /** Pre-fetched on the server so the paper is readable before hydration. */
  initialTest?: PublicMockTestDetail | null;
}

function MetaChip({
  icon: Icon,
  children,
}: {
  icon: typeof Clock3;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 ring-1 ring-gray-200">
      <Icon className="h-3.5 w-3.5 text-[#2433F5]" aria-hidden="true" />
      {children}
    </span>
  );
}

export default function MockTestRunner({
  testId,
  initialTest,
}: MockTestRunnerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const loginHref = `/login?redirect=${encodeURIComponent(
    pathname || `/study-resources/mock-test/${testId}`,
  )}`;
  const { user } = useAuth();

  const [test, setTest] = useState<PublicMockTestDetail | null>(
    initialTest ?? null,
  );
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(!initialTest);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [result, setResult] = useState<MockTestAttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // The paper opens on a start panel; the clock runs only once it is dismissed.
  const [started, setStarted] = useState(false);
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const loadTest = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const detail = await mockTestsApi.getMockTest(testId);
      setTest(detail);
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        router.replace(loginHref);
        return;
      }
      setLoadError(
        err instanceof Error ? err.message : "Failed to load this mock test",
      );
      setTest(null);
    } finally {
      setLoading(false);
    }
  }, [testId, router, loginHref]);

  useEffect(() => {
    if (initialTest) return;
    // Read the paper straight into state; the server already rendered the first
    // paint, so this only fills in when the pre-fetch was unavailable.
    let active = true;
    mockTestsApi
      .getMockTest(testId)
      .then((detail) => {
        if (active) setTest(detail);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as { status?: number }).status === 401) {
          router.replace(loginHref);
          return;
        }
        setLoadError(
          err instanceof Error ? err.message : "Failed to load this mock test",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [testId, initialTest, router, loginHref]);

  const questions = useMemo(() => test?.questions ?? [], [test]);
  const answeredCount = useMemo(
    () => questions.filter((question) => selected[question.id]).length,
    [questions, selected],
  );
  const allAnswered =
    questions.length > 0 && answeredCount === questions.length;

  const handleSelect = (questionId: number, optionId: number) => {
    setSelected((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleClear = (questionId: number) => {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleToggleFlag = (questionId: number) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  /**
   * Sends what is answered. A manual submit still waits for every question, as
   * before; only the timer passes `partial`, because when time is up the
   * student gets a score for what they did rather than losing the attempt.
   */
  const submitAnswers = async (partial: boolean) => {
    if (!test || !user || submitting) return;
    if (!partial && !allAnswered) return;
    if (answeredCount === 0) return;
    const answers: MockTestAnswer[] = questions
      .map((question) => ({
        question_id: question.id,
        option_id: selected[question.id],
      }))
      .filter((answer) => Boolean(answer.option_id));

    setSubmitting(true);
    setSubmitError(null);
    try {
      const attempt = await mockTestsApi.submitMockTest(test.id, answers);
      setResult(attempt);
      setCurrentIndex(0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit your answers",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => submitAnswers(timeUp);

  // The timer reads the latest submit through a ref so its interval never
  // restarts (and never drifts) when an answer changes.
  const submitRef = useRef(submitAnswers);
  useEffect(() => {
    submitRef.current = submitAnswers;
  });

  // Derived, not stored: time is up exactly when a started clock reaches zero.
  const timeUp = started && secondsLeft !== null && secondsLeft <= 0;
  const running = started && !result && secondsLeft !== null && !timeUp;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current === null ? null : current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!started || result || secondsLeft === null || secondsLeft > 0) return;
    void submitRef.current(true);
  }, [started, result, secondsLeft]);

  const handleStart = () => {
    const minutes = Number(test?.duration_minutes) || 0;
    setSecondsLeft(minutes > 0 ? minutes * 60 : null);
    setStarted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRetake = () => {
    setStarted(false);
    setFlagged({});
    setSecondsLeft(null);
    setSelected({});
    setResult(null);
    setSubmitError(null);
    setCurrentIndex(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F6F7FB]">
        <Loader2 size={28} className="animate-spin text-[#2433F5]" />
        <span className="sr-only">Loading mock test</span>
      </div>
    );
  }

  if (loadError || !test) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F6F7FB] px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-gray-900">
            This mock test is not available
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            {loadError ?? "The test may have been unpublished or removed."}
          </p>
          <div className="mt-6 flex justify-center gap-2.5">
            <Link
              href="/study-resources/mock-test"
              className="min-h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-[#EEF0F8]"
            >
              All mock tests
            </Link>
            <button
              type="button"
              onClick={loadTest}
              className="rounded-[10px] bg-[#2433F5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1726C4]"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!result && !started) {
    const minutes = Number(test.duration_minutes) || 0;
    const rules = [
      "Move between questions freely and mark any for review to come back to later.",
      minutes > 0
        ? `The timer starts when you begin. If it runs out, what you have answered is submitted for you${
            user ? "" : " once you are signed in"
          }.`
        : "This test is self-paced, so there is no timer.",
      "Each correct answer is worth one mark. Wrong answers lose nothing.",
      "Sign in to submit. You then get your score and an explanation for every question.",
    ];
    return (
      <div className="min-h-[70vh] bg-[#F6F7FB] py-10 text-[#0B1035]">
        <div className="mx-auto flex w-full max-w-[760px] px-4 sm:px-6 min-[1400px]:px-0 flex-col gap-5 pb-16">
          <Link
            href="/study-resources/mock-test"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-[#2433F5] no-underline"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Back to mock tests
          </Link>
          <div className="flex flex-col gap-6 rounded-[18px] border border-[#E4E7F2] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-3.5">
              <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[#ECEEFF] text-[#2433F5]">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#2433F5]">
                  {[test.board, test.level, test.faculty, test.difficulty]
                    .filter(Boolean)
                    .join(" · ") ||
                    [test.course, test.year].filter(Boolean).join(" · ") ||
                    "Mock test"}
                </span>
                <h1 className="m-0 text-2xl font-bold leading-[1.2] text-gray-900 sm:text-[28px]">
                  {test.title}
                </h1>
              </div>
            </div>

            <dl className="m-0 grid grid-cols-3 gap-3">
              {[
                { label: "Questions", value: questions.length },
                { label: "Minutes", value: minutes > 0 ? minutes : "—" },
                {
                  label: "Full marks",
                  value: test.total_marks || questions.length,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col rounded-xl bg-[#F6F7FB] px-4 py-3.5"
                >
                  <dd className="m-0 order-1 text-2xl font-bold">
                    {stat.value}
                  </dd>
                  <dt className="order-2 text-[13px] text-[#5B6178]">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>

            {test.description?.trim() && (
              <div className="text-sm leading-6 text-[#5B6178]">
                <RichText html={test.description} variant="sm" />
              </div>
            )}

            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-[17px] font-semibold">
                Before you begin
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px] leading-normal text-[#2E3450]">
                {rules.map((rule) => (
                  <li key={rule} className="flex gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                      aria-hidden="true"
                    />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            {questions.length === 0 ? (
              <p className="m-0 rounded-xl border border-dashed border-[#CDD2E4] p-6 text-center text-sm text-[#5B6178]">
                This test has no questions yet. Please check back later.
              </p>
            ) : (
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#2E3450]">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-[18px] w-[18px] accent-[#2433F5]"
                />
                I have read the instructions and I am ready to start.
              </label>
            )}
            {questions.length > 0 && (
              <button
                type="button"
                onClick={handleStart}
                disabled={!agreed}
                className="inline-flex h-[52px] disabled:cursor-not-allowed disabled:opacity-45 items-center justify-center gap-2 rounded-xl border-0 bg-[#2433F5] text-base font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
              >
                Start test
                <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const remaining = questions.length - answeredCount;

  return (
    <div
      className={`min-h-[70vh] py-8 ${result ? "bg-white" : "bg-[#F6F7FB]"}`}
    >
      <div
        className={`mx-auto w-full px-4 sm:px-6 min-[1400px]:px-0 pb-16 ${
          result ? "max-w-350" : "max-w-[760px]"
        }`}
      >
        <Link
          href="/study-resources/mock-test"
          className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#2433F5] no-underline transition-colors hover:text-[#1726C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2433F5] focus-visible:ring-offset-2"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All mock tests
        </Link>

        {result ? (
          <MockTestResultView
            test={test}
            result={result}
            onRetake={handleRetake}
          />
        ) : (
          <>
            <header className="mb-6">
              <h1 className="text-2xl font-bold tracking-[-0.03em] text-gray-900 sm:text-3xl">
                {test.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <MetaChip icon={ClipboardList}>
                  {questions.length} questions
                </MetaChip>
                {test.duration_minutes ? (
                  <MetaChip icon={Clock3}>
                    {test.duration_minutes} min suggested
                  </MetaChip>
                ) : null}
                {test.course && <MetaChip icon={Users}>{test.course}</MetaChip>}
                {test.year && <MetaChip icon={Calendar}>{test.year}</MetaChip>}
              </div>
              {test.description?.trim() && (
                <div className="mt-4 text-sm leading-6 text-gray-600">
                  <RichText html={test.description} variant="sm" />
                </div>
              )}
            </header>

            <div className="mb-4 rounded-[18px] border border-[#E4E7F2] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-gray-700">
                <span>
                  Question {Math.min(currentIndex + 1, questions.length)} of{" "}
                  {questions.length}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-gray-500">
                    {answeredCount}/{questions.length} answered
                  </span>
                  {secondsLeft !== null && (
                    <span
                      role="timer"
                      aria-label="Time left"
                      className={`inline-flex h-10 items-center gap-2 rounded-[10px] px-3.5 text-base font-bold tabular-nums ${
                        secondsLeft <= 60
                          ? "bg-[#FDECEC] text-[#B91C1C]"
                          : secondsLeft <= 300
                            ? "bg-[#FEF3C7] text-[#92400E]"
                            : "bg-[#ECEEFF] text-[#2433F5]"
                      }`}
                    >
                      <Timer className="h-4 w-4" aria-hidden="true" />
                      {formatClock(secondsLeft)}
                    </span>
                  )}
                </span>
              </div>
              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={questions.length}
                aria-valuenow={answeredCount}
                aria-label="Questions answered"
              >
                <div
                  className="h-full rounded-full bg-[#2433F5] transition-[width] duration-300 motion-reduce:transition-none"
                  style={{
                    width: `${
                      questions.length
                        ? (answeredCount / questions.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>

              <ol className="mt-4 flex flex-wrap gap-1.5">
                {questions.map((question, index) => {
                  const isAnswered = Boolean(selected[question.id]);
                  const isCurrent = index === currentIndex;
                  return (
                    <li key={question.id}>
                      <button
                        type="button"
                        onClick={() => setCurrentIndex(index)}
                        aria-current={isCurrent ? "true" : undefined}
                        aria-label={`Question ${index + 1}${
                          isAnswered ? ", answered" : ", not answered"
                        }${flagged[question.id] ? ", marked for review" : ""}`}
                        className={`relative h-8 w-8 rounded-lg text-xs font-bold transition-colors ${
                          flagged[question.id]
                            ? "ring-2 ring-[#F59E0B] ring-offset-1"
                            : ""
                        } ${
                          isCurrent
                            ? "bg-[#2433F5] text-white"
                            : isAnswered
                              ? "bg-[#ECEEFF] text-[#2433F5] hover:bg-[#C9CEFF]"
                              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        {index + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {questions.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[#CDD2E4] bg-white p-10 text-center text-sm text-gray-500">
                This test has no questions yet. Please check back later.
              </div>
            ) : (
              <>
                <MockTestQuestionCard
                  question={currentQuestion}
                  index={currentIndex}
                  selectedOptionId={selected[currentQuestion.id] ?? null}
                  onSelect={(optionId) =>
                    handleSelect(currentQuestion.id, optionId)
                  }
                />

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(currentQuestion.id)}
                    aria-pressed={Boolean(flagged[currentQuestion.id])}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-4 text-sm font-semibold transition-colors ${
                      flagged[currentQuestion.id]
                        ? "border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]"
                        : "border-[#CDD2E4] bg-white text-[#0B1035] hover:bg-[#EEF0F8]"
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={
                        flagged[currentQuestion.id] ? "currentColor" : "none"
                      }
                      aria-hidden="true"
                    />
                    {flagged[currentQuestion.id]
                      ? "Marked for review"
                      : "Mark for review"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClear(currentQuestion.id)}
                    disabled={!selected[currentQuestion.id]}
                    className="min-h-11 border-0 bg-transparent px-2.5 text-sm font-semibold text-[#5B6178] underline disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear response
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((index) => Math.max(0, index - 1))
                    }
                    disabled={currentIndex === 0}
                    className="inline-flex items-center gap-1.5 min-h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-[#EEF0F8] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((index) =>
                        Math.min(questions.length - 1, index + 1),
                      )
                    }
                    disabled={currentIndex >= questions.length - 1}
                    className="inline-flex items-center gap-1.5 min-h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-[#EEF0F8] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            <section
              className="mt-6 rounded-[18px] border border-[#E4E7F2] bg-white p-5"
              aria-label="Submit your answers"
            >
              {timeUp && !submitting && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg border border-[#F59E0B] bg-[#FEF3C7] px-3 py-2 text-sm font-medium text-[#92400E]"
                >
                  {user
                    ? answeredCount > 0
                      ? "Time is up. Submitting what you have answered."
                      : "Time is up, and no questions were answered."
                    : "Time is up. Log in to submit what you have answered."}
                </p>
              )}
              {user ? (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">
                        Ready to submit?
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {remaining > 0
                          ? `${remaining} question${
                              remaining === 1 ? "" : "s"
                            } still unanswered.`
                          : "All questions answered. Your score appears right after you submit."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={(!allAnswered && !timeUp) || submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1726C4] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting && (
                        <Loader2 size={14} className="animate-spin" />
                      )}
                      {submitting ? "Submitting..." : "Submit test"}
                    </button>
                  </div>
                  {submitError && (
                    <p
                      role="alert"
                      className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
                    >
                      {submitError}
                    </p>
                  )}
                </>
              ) : (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
                      <LockKeyhole
                        className="h-4 w-4 text-[#2433F5]"
                        aria-hidden="true"
                      />
                      Log in to submit
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-gray-500">
                      Answer as many questions as you like — nothing is sent
                      until you sign in and submit, so you can explore the paper
                      first.
                    </p>
                  </div>
                  <Link
                    href={loginHref}
                    className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2433F5] focus-visible:ring-offset-2"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Log in to submit
                  </Link>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
