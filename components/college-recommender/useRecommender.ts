import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useAuth } from "@/services/AuthContext";
import type { View } from "./Screens";
import { readProgress, type Progress, type Step } from "./steps";

type Dialog<R> = { type: "refine" | "compare" } | { type: "login"; next?: View } | { type: "details"; item: R };

const noSubscribe = () => () => {};

/** The way through a recommender: the questions, the results and the shortlist. */
export function useRecommender<A extends { gpa: string; level: string }, R extends { id: number }>({
  storageKey, noun, blank, prefill, stepsFor, openShortlist, load, save,
}: {
  storageKey: string;
  /** In the plural, for messages. */
  noun: string;
  blank: A;
  prefill: Partial<A>;
  stepsFor: (answers: A) => Step<A>[];
  /** Back from logging in to save a shortlist. */
  openShortlist: boolean;
  load: (answers: A) => Promise<R[]>;
  /** Adds the items to the student's account, or removes them. */
  save: (items: R[], on: boolean) => Promise<void>;
}) {
  const { isAuthenticated } = useAuth();
  // Storage can be blocked or full. The recommender works without it, only "Continue" is lost.
  const saved = readProgress(useSyncExternalStore(noSubscribe, () => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, () => null), blank, stepsFor);
  const [screen, setScreen] = useState<"intro" | "wizard" | "loading" | "results">("intro");
  const [answers, setAnswers] = useState<A>({ ...blank, ...prefill });
  const [step, setStep] = useState(0);
  const [shortlist, setShortlist] = useState<number[]>([]);
  const [results, setResults] = useState<R[]>([]);
  const [view, setView] = useState<View>("all");
  const [dialog, setDialog] = useState<Dialog<R> | null>(null);
  /** The answers to go back to while one of them is being changed from the results. */
  const [before, setBefore] = useState<A | null>(null);
  const [skippedLogin, setSkippedLogin] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    if (screen === "intro" || before) return;
    const progress: Progress<A> = { answers, step, done: screen === "results", shortlist };
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      // As above.
    }
  }, [storageKey, screen, before, answers, step, shortlist]);

  const find = async (wanted: A = answers, next: View = "all") => {
    const id = ++request.current;
    setScreen("loading");
    try {
      const found = await load(wanted);
      if (id !== request.current) return;
      setResults(found);
      setBefore(null);
      setView(next);
      setScreen("results");
      window.scrollTo(0, 0);
    } catch {
      if (id !== request.current) return;
      toast.error(`Could not check the ${noun}. Please try again.`);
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
    setAnswers({ ...blank, ...prefill });
    setShortlist([]);
    setStep(0);
    setScreen("wizard");
  };

  const picked = results.filter((item) => shortlist.includes(item.id));
  const account = async (items: R[], on: boolean) => {
    if (!isAuthenticated || !items.length) return;
    try {
      await save(items, on);
    } catch {
      toast.error(`Could not update your saved ${noun}`);
    }
  };
  // Signed in, the account's saved items follow the shortlist once it has been opened.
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
  const skipLogin = () => {
    setSkippedLogin(true);
    if (dialog?.type === "login" && dialog.next) setView(dialog.next);
    setDialog(null);
  };

  return {
    isAuthenticated, screen, answers, setAnswers, steps: stepsFor(answers), step, setStep, results, shortlist, picked, view, dialog, setDialog,
    resume: !!saved, editing: !!before, start, find, leave, edit, restart, select, show, skipLogin,
    toggle: (id: number) => select(shortlist.includes(id) ? shortlist.filter((other) => other !== id) : [...shortlist, id]),
    close: () => setDialog(null),
  };
}
