"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { apiService } from "@/services/api";
import { useAuth } from "@/services/AuthContext";
import { STUDENT_STATUS_LABELS } from "@/lib/student-status";
import { clearDraft, readDraft, writeDraft } from "./draft";
import QuestionField from "./QuestionField";
import { answersFor, cardsFor, CARD_COUNT, mergePreferences, PATHS, type Answers } from "./questions";

const PRIMARY =
  "cursor-pointer rounded-[11px] border border-brand-blue bg-brand-blue text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60";
const SECONDARY =
  "cursor-pointer rounded-[11px] border border-[#DDE0E8] bg-white font-medium text-[#11132B] transition-colors hover:bg-[#F4F5F7] disabled:cursor-not-allowed disabled:opacity-60";
const SHELL =
  "flex min-h-screen flex-col bg-white px-5 py-6 text-base leading-normal text-[#11132B] sm:px-[clamp(20px,3vw,40px)]";

// The file has transparent padding, which the negative margins cancel out.
const Logo = () => (
  <Image
    src="/studsphere.png"
    alt="Studsphere"
    width={157}
    height={44}
    loading="eager"
    className="relative -my-1.5 -ml-2.75 h-11 w-auto self-start"
  />
);

export default function OnboardingFlow() {
  const router = useRouter();
  const { user, isAuthenticated, loading, setUser } = useAuth();
  const [ready, setReady] = useState(false);
  const [card, setCard] = useState<number | "done">(1);
  const [status, setStatus] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    let active = true;
    const start = (savedStatus: string, savedAnswers: Answers, savedCard: number) => {
      if (!active) return;
      setStatus(savedStatus);
      setAnswers(savedAnswers);
      setCard(savedCard);
      setReady(true);
    };

    const draft = readDraft();
    if (draft) {
      start(draft.status, draft.answers, draft.card);
      return;
    }
    apiService
      .getProfile()
      .then((response) => {
        const saved = response.data?.preferences?.preferences ?? {};
        const savedStatus = saved.current_status in PATHS ? saved.current_status : "";
        start(savedStatus, answersFor(savedStatus, saved), 1);
      })
      // Nothing to prefill; saving reads the profile again before it writes.
      .catch(() => start("", {}, 1));
    return () => {
      active = false;
    };
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    if (!ready) return;
    if (card === "done") clearDraft();
    else writeDraft({ card, status, answers });
  }, [ready, card, status, answers]);

  useEffect(() => {
    if (ready) headingRef.current?.focus();
  }, [ready, card]);

  if (!ready) return <div className="min-h-screen bg-white" aria-busy="true" />;

  if (card === "done") {
    return (
      <div className={`${SHELL} relative overflow-hidden`}>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 text-center text-[clamp(74px,11.5vw,170px)] leading-[0.72] font-medium tracking-[-0.05em] whitespace-nowrap text-transparent [-webkit-text-stroke:1px_#DDE1FF]"
        >
          Studsphere
        </div>
        <Logo />
        <div className="relative flex flex-1 flex-col items-center justify-center pb-[clamp(64px,8.6vw,124px)] text-center">
          <div className="relative w-[clamp(270px,28vw,370px)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">
            <svg aria-hidden="true" viewBox="0 0 370 257" className="absolute inset-0 size-full overflow-visible">
              <path d="M62 62l11 6.2-11 6.2-11-6.2zM330 70l12 6.7-12 6.7-12-6.7z" fill="#FFB800" />
              <path d="M98 26l7 3.9-7 3.9-7-3.9zM352 118l7 3.9-7 3.9-7-3.9z" fill="#8C9BFF" />
              <path d="M292 30l9 5-9 5-9-5zM28 104l7 3.9-7 3.9-7-3.9z" fill="#0000FF" />
            </svg>
            <Image src="/onboarding/any.svg" alt="" width={640} height={500} className="relative h-auto w-full" />
          </div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-2.5 text-[clamp(30px,3.6vw,46px)] leading-[1.16] font-bold tracking-[-0.025em] outline-none"
          >
            <span className="block font-semibold text-[#777C91]">You’re all set!</span>
            <span className="block">Welcome to Studsphere</span>
          </h1>
          <p className="mt-3.5 max-w-105 text-balance text-[#5B6075]">
            Your home page now shows colleges, scholarships and notices that fit you.
          </p>
          <div className="mt-6.5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => router.push("/")} className={`${PRIMARY} min-h-12 px-6 font-semibold`}>
              Get started
            </button>
            <button type="button" onClick={() => setCard(1)} className={`${SECONDARY} min-h-12 px-5`}>
              Edit answers
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { lead, title, sub, questions } = cardsFor(status)[card - 1];
  const first = card === 1;
  const last = card === CARD_COUNT;
  const values: Answers = first ? { current_status: STUDENT_STATUS_LABELS[status] ?? "" } : answers;
  const touched = questions.some(({ key }) => values[key]?.length);

  const answer = (key: string, value: string | string[]) => {
    if (!first) {
      setAnswers((previous) => ({ ...previous, [key]: value }));
      return;
    }
    const picked = Object.keys(PATHS).find((path) => STUDENT_STATUS_LABELS[path] === value) ?? "";
    if (picked === status) return;
    setStatus(picked);
    // Each status has its own options, so only the shared last card carries over.
    setAnswers(({ heard_from }): Answers => (heard_from ? { heard_from } : {}));
  };

  const finish = async () => {
    setSaving(true);
    setError("");
    try {
      const profile = await apiService.getProfile();
      await apiService.savePreferences({
        preference_role: "student",
        preference_flow: "onboarding",
        preferences: mergePreferences(profile.data?.preferences?.preferences ?? {}, status, answers),
      });
      if (user) setUser({ ...user, current_status: status || undefined });
      setCard("done");
    } catch {
      setError("We couldn’t save your answers. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${SHELL} gap-7`}>
      <div className="flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={() => router.push("/")}
          aria-label="Close and finish later"
          title="Close and finish later"
          className="-mr-3 flex size-11 cursor-pointer items-center justify-center rounded-[11px] text-[#5B6075] transition-colors hover:bg-[#F4F5F7]"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.6} />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center">
        <div
          className={`flex w-full max-w-260 flex-col gap-6 md:flex-row ${
            first ? "md:w-auto md:items-center md:gap-28" : "md:items-start md:gap-16"
          }`}
        >
          <div className={`flex flex-col gap-3 ${first ? "" : "md:flex-[1_1_320px]"}`}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-[clamp(25px,2.7vw,34px)] leading-[1.22] font-semibold tracking-[-0.02em] text-balance outline-none"
            >
              <span className="block text-[#777C91]">{lead}</span>
              <span className="block">{title}</span>
            </h1>
            <p className="max-w-82.5 text-sm text-[#5B6075]">{sub}</p>
            <Image
              src={`/onboarding/${status || "any"}.svg`}
              alt=""
              width={640}
              height={500}
              loading="eager"
              className="mt-3.5 -ml-2.5 hidden h-auto w-57.5 sm:block"
            />
          </div>

          <div className={`flex min-w-0 flex-col gap-6.5 ${first ? "" : "md:flex-[1_1_540px]"}`}>
            {questions.map((question) => (
              <QuestionField
                key={`${card}-${question.key}`}
                question={question}
                groupLabel={question.label || title}
                singleColumn={first}
                value={values[question.key] ?? (question.many ? [] : "")}
                onChange={(value) => answer(question.key, value)}
              />
            ))}

            {card === 4 && (
              <p className="rounded-[10px] bg-[#F5F6FA] px-3.5 py-2.75 text-sm text-[#4A4F66]">
                One short summary a day, on Studsphere. You can change this any time.
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm text-[#B3261E]">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={last ? finish : () => setCard(card + 1)}
              className={`${touched ? PRIMARY : SECONDARY} min-h-11 self-start px-4.5 font-medium`}
            >
              {saving ? "Saving..." : !touched ? "Skip" : last ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-5 items-center justify-center gap-3.5">
        <div aria-hidden="true" className="flex items-center gap-1.5">
          {Array.from({ length: CARD_COUNT }, (_, index) => (
            <span
              key={index}
              className={`h-1.5 rounded-[3px] ${index + 1 === card ? "w-5.5 bg-brand-blue" : "w-1.5 bg-[#C3C7D8]"}`}
            />
          ))}
        </div>
        <span className="text-[13px] text-[#5B6075]">
          {card} of {CARD_COUNT}
        </span>
      </div>
    </div>
  );
}
