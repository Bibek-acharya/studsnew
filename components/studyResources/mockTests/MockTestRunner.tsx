"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  clearAttempt,
  formatClock,
  readAttempt,
  writeAttempt,
  type MockTestAttemptDraft,
} from "@/lib/mockTestAttempt";
import { useAuth } from "@/services/AuthContext";
import {
  mockTestsApi,
  type MockTestAnswer,
  type MockTestAttemptResult,
  type PublicMockTestDetail,
} from "@/services/mockTestsApi";
import MockTestExam from "./MockTestExam";
import MockTestIntro from "./MockTestIntro";
import MockTestResultView from "./MockTestResultView";

interface MockTestRunnerProps {
  testId: number;
  /** Pre-fetched on the server so the paper is readable before hydration. */
  initialTest?: PublicMockTestDetail | null;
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

  const [attempt, setAttempt] = useState<MockTestAttemptDraft | null>(null);
  const [screen, setScreen] = useState<"intro" | "exam">("intro");
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<MockTestAttemptResult | null>(null);
  const [secondsUsed, setSecondsUsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const inFlight = useRef(false);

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

  // A reload, a login or coming back later picks the attempt up where it was.
  useEffect(() => {
    if (!test) return;
    const restore = () => {
      const saved = readAttempt(test.id);
      if (!saved) return;
      const answeredIds = Object.keys(saved.answers).map(Number);
      const usable = answeredIds.some((id) => test.questions.some((question) => question.id === id));
      // Nothing worth keeping: the paper changed, or the time ran out on a blank one.
      const expired = saved.endsAt !== null && saved.endsAt <= Date.now();
      if (!usable && (expired || answeredIds.length > 0)) {
        clearAttempt(test.id);
        return;
      }
      setNow(Date.now());
      setAttempt(saved);
      setScreen("exam");
    };
    restore();
  }, [test]);

  useEffect(() => {
    if (attempt) writeAttempt(testId, attempt);
  }, [attempt, testId]);

  const secondsLeft =
    attempt && attempt.endsAt !== null
      ? Math.max(0, Math.ceil((attempt.endsAt - now) / 1000))
      : null;
  const timeUp = secondsLeft === 0;

  // The clock is the wall clock, so it keeps running while the page is closed.
  const running = secondsLeft !== null && !timeUp;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const submitAnswers = async () => {
    if (!test || !user || !attempt || inFlight.current) return;
    const answers: MockTestAnswer[] = test.questions.flatMap(({ id }) =>
      attempt.answers[id] ? [{ question_id: id, option_id: attempt.answers[id] }] : [],
    );
    if (answers.length === 0) return;

    inFlight.current = true;
    setSubmitting(true);
    setSubmitError(null);
    const finishedAt = Math.min(Date.now(), attempt.endsAt ?? Infinity);
    try {
      const graded = await mockTestsApi.submitMockTest(test.id, answers);
      clearAttempt(test.id);
      setAttempt(null);
      setSecondsUsed(Math.round((finishedAt - attempt.startedAt) / 1000));
      setResult(graded);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        setSessionExpired(true);
        setSubmitError("Your session has expired. Log in again to submit; your answers are saved.");
      } else {
        setSubmitError(
          err instanceof Error ? err.message : "Could not submit your answers",
        );
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  // Through a ref, so the effect below fires on time running out (or on the
  // session loading after a login) and not on every answer.
  const submitRef = useRef(submitAnswers);
  useEffect(() => {
    submitRef.current = submitAnswers;
  });
  const signedIn = Boolean(user);
  useEffect(() => {
    if (timeUp && signedIn) void submitRef.current();
  }, [timeUp, signedIn]);

  const handleStart = () => {
    const startedAt = Date.now();
    setNow(startedAt);
    if (!attempt) {
      const minutes = Number(test?.duration_minutes) || 0;
      setAttempt({
        startedAt,
        endsAt: minutes > 0 ? startedAt + minutes * 60_000 : null,
        current: 0,
        answers: {},
        flagged: {},
      });
    }
    setScreen("exam");
    window.scrollTo({ top: 0 });
  };

  const handleRestart = () => {
    clearAttempt(testId);
    setAttempt(null);
    setResult(null);
    setSubmitError(null);
    setAgreed(false);
    setScreen("intro");
    window.scrollTo({ top: 0 });
  };

  const handleExit = () => {
    setScreen("intro");
    window.scrollTo({ top: 0 });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-brand-blue" />
        <span className="sr-only">Loading mock test</span>
      </div>
    );
  }

  if (loadError || !test) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4">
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
              className="rounded-[10px] bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="no-bottom-nav min-h-screen bg-[#F6F7FB] text-[#0B1035]">
        <div className="mx-auto w-full max-w-[1180px] px-3.5 pb-8 pt-4 sm:px-6 sm:pb-[60px] sm:pt-[30px]">
          <MockTestResultView
            test={test}
            result={result}
            secondsUsed={secondsUsed}
            onRetake={handleRestart}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="no-bottom-nav min-h-screen bg-[#F6F7FB] text-[#0B1035]">
      {screen === "exam" && attempt && test.questions.length > 0 ? (
        <MockTestExam
          test={test}
          attempt={attempt}
          onChange={(change) =>
            setAttempt((previous) => previous && { ...previous, ...change })
          }
          secondsLeft={secondsLeft}
          loginHref={signedIn && !sessionExpired ? null : loginHref}
          submitting={submitting}
          submitError={submitError}
          onSubmit={submitAnswers}
          onExit={handleExit}
          onRestart={handleRestart}
        />
      ) : (
        <MockTestIntro
          test={test}
          agreed={agreed}
          onAgree={setAgreed}
          onStart={handleStart}
          resumeNote={
            !attempt
              ? null
              : secondsLeft === null
                ? "Your answers are saved."
                : `${formatClock(secondsLeft)} left. The timer is still running.`
          }
        />
      )}
    </div>
  );
}
