"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toast } from "sonner";
import AskCollegeDialog from "@/components/compare-colleges/AskCollegeDialog";
import CollegeLogo from "@/components/compare-colleges/CollegeLogo";
import type { CompareCollege } from "@/components/compare-colleges/compareData";
import { setSaved } from "@/components/compare-colleges/useSavedColleges";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { apiService, type CollegeRecommendation } from "@/services/api";
import { useAuth } from "@/services/AuthContext";
import { feeText, logoOf } from "./CollegeCard";
import CollegePanel from "./CollegePanel";
import Results, { type View } from "./Results";
import { parseProgress, START, stepsFor, STORAGE_KEY, toRequest, type Answers, type Progress } from "./steps";
import Wizard, { CTA, FocusHeader, Picture } from "./Wizard";

type Screen = "intro" | "wizard" | "loading" | "results";
type Dialog =
  | { type: "refine" | "compare" }
  | { type: "login"; next?: View }
  | { type: "details"; college: CollegeRecommendation }
  | { type: "ask"; college: CompareCollege };

const LOGIN = `/login?redirect=${encodeURIComponent("/college-recommender?view=shortlist")}`;

// Storage can be blocked or full. The recommender works without it, only "Continue" is lost.
const readSaved = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};
const noSubscribe = () => () => {};

const CAN_APPLY = { yes: "Yes", check: "Check with the college", no: "No" };
const COMPARED: [string, (college: CollegeRecommendation) => string][] = [
  ["Match", (c) => `${c.match_score}%`],
  ["Best course for you", (c) => c.course],
  ["Can you apply?", (c) => CAN_APPLY[c.can_apply]],
  ["Class time", (c) => c.class_time || "Not listed"],
  ["Yearly cost", feeText],
  ["Location", (c) => c.location || "Not listed"],
  ["University or board", (c) => c.affiliation || "Not listed"],
  ["Hostel", (c) => (c.hostel ? "Yes" : "Not listed")],
];

const heading = (id: string, text: string) => <h2 id={id} className="text-xl font-bold leading-7 text-[#111827]">{text}</h2>;

export default function CollegeRecommenderPage({ prefill, openShortlist }: { prefill: Partial<Answers>; openShortlist: boolean }) {
  const { isAuthenticated } = useAuth();
  const saved = parseProgress(useSyncExternalStore(noSubscribe, readSaved, () => null));
  const [screen, setScreen] = useState<Screen>("intro");
  const [answers, setAnswers] = useState<Answers>({ ...START, ...prefill });
  const [step, setStep] = useState(0);
  const [shortlist, setShortlist] = useState<number[]>([]);
  const [results, setResults] = useState<CollegeRecommendation[]>([]);
  const [view, setView] = useState<View>("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** The answers to go back to while one of them is being changed from the results. */
  const [before, setBefore] = useState<Answers | null>(null);
  const [skippedLogin, setSkippedLogin] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    if (screen === "intro" || before) return;
    const progress: Progress = { answers, step, done: screen === "results", shortlist };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // See readSaved.
    }
  }, [screen, before, answers, step, shortlist]);

  const find = async (wanted: Answers, next: View = "all") => {
    const id = ++request.current;
    setScreen("loading");
    try {
      const { data } = await apiService.getCollegeRecommenderRecommendations(toRequest(wanted));
      if (id !== request.current) return;
      setResults(data.recommendations ?? []);
      setBefore(null);
      setView(next);
      setScreen("results");
      window.scrollTo(0, 0);
    } catch {
      if (id !== request.current) return;
      toast.error("Could not check the colleges. Please try again.");
      setScreen("wizard");
    }
  };

  const start = (next: View = "all") => {
    if (saved) {
      setAnswers(saved.answers);
      setStep(saved.step);
      setShortlist(saved.shortlist);
      if (saved.done) return find(saved.answers, next);
    }
    setScreen("wizard");
  };

  // Back from logging in to save a shortlist.
  const returned = useRef(false);
  const canReturn = openShortlist && !!saved?.done;
  useEffect(() => {
    if (!canReturn || returned.current) return;
    returned.current = true;
    start("shortlist");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the saved progress is first readable
  }, [canReturn]);

  const leave = () => {
    request.current++;
    if (before) {
      setAnswers(before);
      setBefore(null);
      setScreen("results");
      return;
    }
    setScreen("intro");
    toast("Saved. You can finish it later.");
  };
  const edit = (index: number) => {
    setDialog(null);
    setBefore(answers);
    setStep(index);
    setScreen("wizard");
  };
  const restart = () => {
    setDialog(null);
    setAnswers({ ...START, ...prefill });
    setShortlist([]);
    setStep(0);
    setScreen("wizard");
  };

  const picked = results.filter((college) => shortlist.includes(college.id));
  const account = async (colleges: CollegeRecommendation[], on: boolean) => {
    if (!isAuthenticated || !colleges.length) return;
    try {
      await setSaved(colleges.map(({ id, institution_id = 0 }) => ({ id, institutionId: institution_id })), on);
    } catch {
      toast.error("Could not update your saved colleges");
    }
  };
  // Signed in, the account's saved colleges follow the shortlist once it has been opened.
  const showShortlist = view !== "all";
  useEffect(() => {
    if (screen === "results" && showShortlist) void account(picked, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- later changes are saved one by one in `select`
  }, [screen, showShortlist, isAuthenticated]);

  const select = (ids: number[]) => {
    setShortlist(ids);
    if (view === "all") return;
    const changed = results.filter(({ id }) => ids.includes(id) !== shortlist.includes(id));
    void account(changed, ids.length > shortlist.length);
  };
  const show = (next: View) => {
    if (next === "shortlist" && picked.length && !isAuthenticated && !skippedLogin) return setDialog({ type: "login", next });
    setView(next);
    window.scrollTo(0, 0);
  };
  const close = () => setDialog(null);

  if (screen === "wizard" || screen === "loading") {
    return (
      <div className="no-bottom-nav flex min-h-dvh flex-col bg-white">
        <FocusHeader action={before ? "Back to results" : "Save and exit"} onAction={leave} onHome={leave} />
        {screen === "wizard" ? (
          <Wizard
            answers={answers}
            index={step}
            editing={!!before}
            onChange={setAnswers}
            onStep={setStep}
            onDone={() => find(answers)}
          />
        ) : (
          <section role="status" className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center">
            <Picture name="finding-seek" className="h-[360px] max-w-[460px] motion-safe:animate-pulse" />
            <h1 className="text-[25px] font-semibold leading-[1.22] tracking-[-0.02em] text-[#111827] lg:text-[32px]">Checking colleges against your answers</h1>
          </section>
        )}
      </div>
    );
  }

  if (screen === "intro") {
    return (
      <div className="flex min-h-[calc(100vh-149px)] items-center justify-center bg-white px-3 py-8 text-[#111827] xs:px-4 sm:px-6 lg:px-8">
        <div className="grid w-full max-w-350 items-center gap-8 lg:grid-cols-2 lg:gap-20">
          <div className="flex min-w-0 flex-col items-start gap-[18px]">
            <h1 className="text-balance text-[34px] font-bold leading-[1.14] tracking-[-0.03em] sm:text-[clamp(36px,4.4vw,56px)]">Find the right college for you</h1>
            <p className="max-w-[46ch] text-base leading-[1.6] text-[#4b5563] sm:text-lg">
              Tell us your marks, your budget and your goal. We will match you with colleges you can join in Nepal.
            </p>
            <button type="button" onClick={() => start()} className={`${CTA} mt-2.5 min-h-[54px] rounded-[11px] px-8 text-[17px] font-semibold`}>
              {saved ? "Continue" : "Get started"}
            </button>
          </div>
          <div>
            <Picture name="finding-seek" className="h-65 lg:h-[min(400px,58vh)]" />
            <p className="mt-3 text-center text-xs text-[#5b6472]">
              Free illustrations from <a href="https://www.streamlinehq.com" target="_blank" rel="noopener" className="underline hover:text-brand-blue">Streamline</a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const steps = stepsFor(answers);
  return (
    <>
      <Results
        answers={answers}
        results={results}
        shortlist={shortlist}
        view={view}
        onView={show}
        onSelect={select}
        onOpen={(college) => setDialog({ type: "details", college })}
        onRefine={() => setDialog({ type: "refine" })}
        onChangeCourse={() => edit(steps.findIndex(({ name }) => name === "Course"))}
        onCompare={() => setDialog({ type: "compare" })}
      />
      {/* Above the site's fixed header and phone tab bar. */}
      <div className="relative z-[200]">
        {dialog?.type === "details" && (
          <CollegePanel
            result={dialog.college}
            saved={shortlist.includes(dialog.college.id)}
            onSave={() => {
              const { id } = dialog.college;
              select(shortlist.includes(id) ? shortlist.filter((other) => other !== id) : [...shortlist, id]);
            }}
            onAsk={(college) => setDialog(isAuthenticated ? { type: "ask", college } : { type: "login" })}
            onClose={close}
          />
        )}
        {dialog?.type === "ask" && <AskCollegeDialog college={dialog.college} onClose={close} />}
        {dialog?.type === "login" && (
          <DialogShell titleId="login-title" title={heading("login-title", "Log in to continue")} onClose={close}>
            <p className="text-[15px] leading-[23px] text-[#4b5563]">
              Log in to save your shortlist to your account and ask colleges about admission. Your answers stay as they are.
            </p>
            <Link href={LOGIN} className={`${CTA} grid h-[50px] shrink-0 place-items-center`}>Log in</Link>
            <button
              type="button"
              onClick={() => {
                close();
                setSkippedLogin(true);
                if (dialog.next) setView(dialog.next);
              }}
              className="h-12 shrink-0 rounded-[10px] text-base font-semibold text-[#374151] hover:bg-[#f3f4f6]"
            >
              Not now
            </button>
          </DialogShell>
        )}
        {dialog?.type === "refine" && (
          <DialogShell titleId="refine-title" title={heading("refine-title", "Refine your answers")} onClose={close}>
            <ul className="-my-2 divide-y divide-[#e9ebef]">
              {steps.map(({ name, summary }, i) => (
                <li key={name} className="flex min-h-14 items-center gap-3.5">
                  <span className="min-w-0 flex-1 py-[7px]">
                    <span className="block text-[13px] leading-[19px] text-[#5b6472]">{name}</span>
                    <span className="block text-[15px] font-semibold leading-[21px] text-[#111827]">{summary || "Skipped"}</span>
                  </span>
                  <button type="button" onClick={() => edit(i)} aria-label={`Edit ${name}`} className="-mr-3 min-h-11 rounded-lg px-3 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4ff]">
                    Edit
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={restart} className="h-12 w-full shrink-0 rounded-[10px] border border-[#c3c7d0] text-[15px] font-semibold text-[#1f2937] hover:bg-[#f9fafb]">
              Start again
            </button>
          </DialogShell>
        )}
        {dialog?.type === "compare" && (
          <DialogShell size="wide" titleId="compare-title" title={heading("compare-title", "Compare your shortlist")} onClose={close}>
            <div className="shrink-0 overflow-x-auto rounded-[10px] border border-[#dfe3ec]">
              <table className="w-full min-w-[520px] table-fixed text-left align-top">
                <thead>
                  <tr>
                    <th scope="col" className="w-[24%] p-3.5 align-bottom text-sm text-[#475569]">Compare</th>
                    {picked.map((college) => (
                      <th key={college.id} scope="col" className="p-3.5 align-bottom text-[15px] leading-[21px] text-[#111827]">
                        <CollegeLogo src={logoOf(college)} name={college.name} className="mb-2 h-14 w-25 object-left" initialsClassName="mb-2 h-14 w-16 text-xl" />
                        {college.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARED.map(([label, value]) => (
                    <tr key={label} className="border-t border-[#e9ecf3] align-top">
                      <th scope="row" className="px-3.5 py-[13px] text-sm font-semibold leading-5 text-[#475569]">{label}</th>
                      {picked.map((college) => (
                        <td key={college.id} className="px-3.5 py-[13px] text-[15px] font-semibold leading-[22px] text-[#1f2937]">{value(college)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link
              href={`/compare-colleges/result?${picked.map(({ id }, i) => `college${i + 1}=${id}`).join("&")}`}
              className={`${CTA} grid h-[50px] shrink-0 place-items-center`}
            >
              Open the full comparison
            </Link>
          </DialogShell>
        )}
      </div>
    </>
  );
}
