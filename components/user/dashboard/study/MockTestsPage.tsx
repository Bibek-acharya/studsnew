"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RetryError from "@/components/user/dashboard/help/RetryError";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import MockTestResultView from "@/components/studyResources/mockTests/MockTestResultView";
import {
  mockTestsApi,
  type MockTestAttemptResult,
  type MockTestHistoryItem,
  type MockTestProgress,
  type PublicMockTest,
  type PublicMockTestDetail,
} from "@/services/mockTestsApi";
import { studyClassApi, classLabel, parseClassLabel } from "@/services/studyClassApi";
import { btnOutline, card, errorMessage } from "@/components/user/dashboard/posts/postHelpers";
import ClassPicker from "./ClassPicker";

const PASS_MARK = 40;
const BROWSE = "/study-resources/mock-test";
const DIFF: Record<string, string> = {
  Easy: "bg-[#E7F6EC] text-[#15803D]",
  Medium: "bg-[#FDF1E3] text-[#B45309]",
  Hard: "bg-[#FDECEC] text-[#B91C1C]",
};

type Filter = "all" | "passed" | "failed";

function dateLabel(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

type Review =
  | { state: "loading"; item: MockTestHistoryItem }
  | { state: "gone"; item: MockTestHistoryItem }
  | { state: "ready"; item: MockTestHistoryItem; test: PublicMockTestDetail; result: MockTestAttemptResult };

export default function MockTestsPage() {
  const router = useRouter();
  const [cls, setCls] = useState<string | null>(null);
  const [progress, setProgress] = useState<MockTestProgress | null>(null);
  const [history, setHistory] = useState<MockTestHistoryItem[]>([]);
  const [recs, setRecs] = useState<PublicMockTest[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [review, setReview] = useState<Review | null>(null);

  const load = useCallback(
    () =>
      Promise.all([
        mockTestsApi.getMyProgress(),
        mockTestsApi.getMyHistory(),
        studyClassApi.get().then(
          (c) => classLabel(c),
          () => "",
        ),
      ]).then(
        ([p, h, c]) => {
          setProgress(p);
          setHistory(h);
          setCls(c);
          setError("");
          setLoading(false);
        },
        (err) => {
          setError(errorMessage(err, "Could not load your mock tests."));
          setLoading(false);
        },
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (cls === null) return;
    let cancelled = false;
    const { level, faculty } = parseClassLabel(cls);
    mockTestsApi
      .listMockTests({ sort: "popular", limit: 6, facets: level ? { level: [level], faculty: [faculty] } : {} })
      .then(
        (p) => !cancelled && setRecs(p.items),
        () => !cancelled && setRecs([]),
      );
    return () => {
      cancelled = true;
    };
  }, [cls]);

  function changeClass(label: string) {
    const previous = cls;
    setCls(label);
    studyClassApi.set(parseClassLabel(label)).catch(() => setCls(previous));
  }

  function openReview(item: MockTestHistoryItem) {
    setReview({ state: "loading", item });
    Promise.all([mockTestsApi.getMockTest(item.testId), mockTestsApi.getAttempt(item.testId, item.attemptId)]).then(
      ([test, result]) => setReview({ state: "ready", item, test, result }),
      () => setReview({ state: "gone", item }),
    );
  }

  const passed = history.filter((h) => h.percent >= PASS_MARK);
  const failed = history.filter((h) => h.percent < PASS_MARK);
  const rows = filter === "passed" ? passed : filter === "failed" ? failed : history;
  const stats = [
    { label: "Tests taken", value: String(progress?.taken ?? 0), note: "All your submitted tests" },
    { label: "Average score", value: progress?.taken ? `${progress.average_percent}%` : "—", note: "Pass mark is 40%" },
    { label: "Best score", value: progress?.taken ? `${progress.best_percent}%` : "—", note: history.slice().sort((a, b) => b.percent - a.percent)[0]?.title ?? "Take a test to set one" },
    { label: "Last result", value: history[0] ? `${history[0].percent}%` : "—", note: history[0]?.title ?? "No tests yet" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1035]">Mock Tests</h1>
          <p className="mt-1 max-w-xl text-[15px] text-[#5B6178]">Tests picked for your class, and everything you’ve taken.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ClassPicker value={cls ?? ""} onChange={changeClass} disabled={cls === null} />
          <Link href={BROWSE} className={btnOutline}>
            Browse all mock tests
          </Link>
        </div>
      </div>

      {error ? (
        <RetryError
          message={error}
          onRetry={() => {
            setLoading(true);
            void load();
          }}
        />
      ) : loading ? (
        <p className="py-10 text-center text-sm text-[#5B6178]">Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className={`${card} flex flex-col gap-1 p-4`}>
                <span className="text-[13px] font-semibold text-[#5B6178]">{s.label}</span>
                <span className="text-[26px] font-bold text-[#0B1035]">{s.value}</span>
                <span className="truncate text-[12.5px] text-[#5B6178]">{s.note}</span>
              </div>
            ))}
          </div>

          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0B1035]">{cls ? `Recommended for ${cls}` : "Popular right now"}</h2>
              <span className="text-[13px] text-[#5B6178]">Picked for your level and faculty.</span>
            </div>
            {recs.length === 0 ? (
              <p className="text-sm text-[#5B6178]">No mock tests for this class yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recs.map((m) => (
                  <article key={m.id} className={`${card} flex flex-col gap-2 p-4`}>
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
                      {m.difficulty && <span className={`rounded-md px-2 py-0.5 ${DIFF[m.difficulty] ?? "bg-[#F1F2F8] text-[#5B6178]"}`}>{m.difficulty}</span>}
                      <span className="text-[#5B6178]">{[m.test_type, m.board].filter(Boolean).join(" · ")}</span>
                    </div>
                    <h3 className="text-[15px] font-bold text-[#0B1035]">{m.title}</h3>
                    <span className="text-[13px] text-[#5B6178]">
                      {m.question_count} questions{m.duration_minutes ? ` · ${m.duration_minutes} min` : ""} · {m.total_marks} marks
                    </span>
                    <Link href={`${BROWSE}/${m.id}`} className={`${btnOutline} mt-auto`}>
                      Start test
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>

          {history.length === 0 ? (
            <section className={`${card} flex flex-col items-center gap-3 px-6 pb-12 pt-12 text-center`}>
              <h3 className="text-xl font-bold text-[#0B1035]">You haven’t taken a mock test yet</h3>
              <p className="max-w-md text-[15px] text-[#5B6178]">Pick one above. Your scores and answers are kept here so you can see how you’re improving.</p>
            </section>
          ) : (
            <>
              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0B1035]">Recently taken</h2>
                  <span className="text-[13px] text-[#5B6178]">Your last three results.</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  {history.slice(0, 3).map((x) => (
                    <article key={x.attemptId} className={`${card} flex flex-col gap-3 p-4`}>
                      <div className="flex items-center gap-3">
                        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${x.percent >= PASS_MARK ? "bg-[#E7F6EC] text-[#15803D]" : "bg-[#FDECEC] text-[#B91C1C]"}`}>{x.percent}%</span>
                        <div className="min-w-0">
                          <h3 className="truncate text-[15px] font-bold text-[#0B1035]">{x.title}</h3>
                          <span className="text-[12.5px] text-[#5B6178]">{dateLabel(x.at)} · {x.score} / {x.total}</span>
                        </div>
                      </div>
                      <button type="button" onClick={() => openReview(x)} className={btnOutline} aria-label={`Review answers for ${x.title}`}>
                        Review answers
                      </button>
                    </article>
                  ))}
                </div>
              </section>

              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0B1035]">Mock test history</h2>
                  <span className="text-[13px] text-[#5B6178]">Every test you’ve submitted.</span>
                </div>
                <div role="tablist" className="flex gap-2">
                  {(
                    [
                      ["all", "All", history.length],
                      ["passed", "Passed", passed.length],
                      ["failed", "Not passed", failed.length],
                    ] as [Filter, string, number][]
                  ).map(([id, label, count]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={filter === id}
                      onClick={() => setFilter(id)}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${filter === id ? "bg-[#0000F0] text-white" : "bg-[#F1F2F8] text-[#2E3450]"}`}
                    >
                      {label} <span className="opacity-80">{count}</span>
                    </button>
                  ))}
                </div>
                <div role="table" className={`${card} no-scrollbar overflow-x-auto`}>
                  <div role="row" className="grid min-w-[640px] grid-cols-[2fr_1fr_1fr_.7fr_1fr_.8fr] gap-3 border-b border-[#E4E7F2] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#5B6178]">
                    <span role="columnheader">Test</span>
                    <span role="columnheader">Date</span>
                    <span role="columnheader">Score</span>
                    <span role="columnheader">%</span>
                    <span role="columnheader">Result</span>
                    <span role="columnheader" />
                  </div>
                  {rows.map((x) => (
                    <div key={x.attemptId} role="row" className="grid min-w-[640px] grid-cols-[2fr_1fr_1fr_.7fr_1fr_.8fr] items-center gap-3 border-b border-[#EEF0F6] px-4 py-3 text-sm last:border-0">
                      <div role="cell" className="min-w-0">
                        <span className="block truncate font-semibold text-[#0B1035]">{x.title}</span>
                        <span className="block truncate text-[12.5px] text-[#5B6178]">{[x.subject, x.difficulty].filter(Boolean).join(" · ")}</span>
                      </div>
                      <span role="cell">{dateLabel(x.at)}</span>
                      <span role="cell">{x.score} / {x.total}</span>
                      <span role="cell">{x.percent}%</span>
                      <span role="cell" className={x.percent >= PASS_MARK ? "font-semibold text-[#15803D]" : "font-semibold text-[#B91C1C]"}>
                        {x.percent >= PASS_MARK ? "Passed" : "Not passed"}
                      </span>
                      <span role="cell">
                        <button type="button" onClick={() => openReview(x)} className="font-semibold text-[#0000F0]">
                          Review
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      )}

      {review && (
        <DialogShell titleId="mock-review-title" title={review.item.title} onClose={() => setReview(null)}>
          {review.state === "loading" && <p className="py-8 text-center text-sm text-[#5B6178]">Loading your answers…</p>}
          {review.state === "gone" && (
            <p className="py-8 text-center text-sm text-[#5B6178]">
              This test is no longer available, so its questions can’t be shown. Your score ({review.item.percent}%) is kept in your history.
            </p>
          )}
          {review.state === "ready" && (
            <MockTestResultView
              test={review.test}
              result={review.result}
              onRetake={() => {
                setReview(null);
                router.push(`${BROWSE}/${review.item.testId}`);
              }}
            />
          )}
        </DialogShell>
      )}
    </div>
  );
}

