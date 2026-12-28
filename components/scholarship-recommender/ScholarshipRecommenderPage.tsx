"use client";

import { useState } from "react";
import Recommender from "@/components/college-recommender/Recommender";
import { CompareTable } from "@/components/college-recommender/Screens";
import { useRecommender } from "@/components/college-recommender/useRecommender";
import { apiService, scholarshipApi, type ScholarshipRecommendation } from "@/services/api";
import Results from "./Results";
import { awardOf, daysLeft, Monogram, NEEDS } from "./ScholarshipCard";
import ScholarshipPanel from "./ScholarshipPanel";
import { answer, START, stepsFor, STORAGE_KEY, toRequest, type Answers } from "./steps";

const COMPARED: [string, (scholarship: ScholarshipRecommendation) => string][] = [
  ["Match", (s) => `${s.score}%`],
  ["You get", awardOf],
  ["Last date", (s) => (s.days_left === null ? "Not listed" : `${s.deadline} (${daysLeft(s.days_left)})`)],
  ["Study in", (s) => s.place],
  ["Given by", (s) => s.provider || "Not listed"],
  ["What you do", (s) => s.needs.map((need) => NEEDS[need]).join(", ") || "No exam listed"],
  ["Papers", (s) => (s.documents.length ? `${s.documents.length} to collect` : "Not listed")],
];

async function save(scholarships: ScholarshipRecommendation[], on: boolean) {
  const bookmarks = await apiService.getBookmarksByType("scholarships");
  await Promise.all(scholarships.map(({ id }) => {
    const existing = bookmarks.find((bookmark) => bookmark.item_id === id);
    if (on) return existing ? undefined : apiService.createBookmark(id, "scholarships");
    return existing && apiService.deleteBookmark(existing.id);
  }));
}

export default function ScholarshipRecommenderPage({ prefill, openShortlist }: { prefill: Partial<Answers>; openShortlist: boolean }) {
  const [papers, setPapers] = useState<Record<number, string[]>>({});
  const flow = useRecommender<Answers, ScholarshipRecommendation>({
    storageKey: STORAGE_KEY, noun: "scholarships", blank: START, prefill, stepsFor, openShortlist, save,
    load: async (answers) => (await scholarshipApi.recommendScholarships(toRequest(answers))).data.scholarships ?? [],
  });
  const { answers, dialog, setDialog, shortlist, steps, close } = flow;

  return (
    <Recommender
      flow={flow}
      answer={answer}
      intro={{
        title: "Find scholarships you can apply for",
        text: "Tell us your level, your GPA and a little about you. We will show scholarships in Nepal and abroad, with the last date for each one.",
        picture: "star-prize-reward",
      }}
      finish="Find my scholarships"
      loading="Reading the scholarship rules"
      login={{
        text: "Log in to save your shortlist to your account. Your answers stay as they are.",
        href: `/login?redirect=${encodeURIComponent("/scholarship-recommender?view=shortlist")}`,
      }}
      dialogs={
        <>
          {dialog?.type === "details" && (
            <ScholarshipPanel
              scholarship={dialog.item}
              answers={answers}
              saved={shortlist.includes(dialog.item.id)}
              papers={papers[dialog.item.id] ?? []}
              onPapers={(ready) => setPapers({ ...papers, [dialog.item.id]: ready })}
              onSave={() => flow.toggle(dialog.item.id)}
              onClose={close}
            />
          )}
          {dialog?.type === "compare" && (
            <CompareTable
              items={flow.picked}
              head={(scholarship) => (
                <>
                  <Monogram scholarship={scholarship} className="mb-2 h-12 w-12 text-base" />
                  {scholarship.title}
                </>
              )}
              rows={COMPARED}
              onClose={close}
            />
          )}
        </>
      }
    >
      <Results
        answers={answers}
        results={flow.results}
        shortlist={shortlist}
        view={flow.view}
        signedIn={flow.isAuthenticated}
        onView={flow.show}
        onSelect={flow.select}
        onToggle={flow.toggle}
        onOpen={(scholarship) => setDialog({ type: "details", item: scholarship })}
        onRefine={() => setDialog({ type: "refine" })}
        onChangeCourse={() => flow.edit(steps.findIndex(({ name }) => name === "Course"))}
        onCompare={() => setDialog({ type: "compare" })}
        onLogin={() => setDialog({ type: "login" })}
      />
    </Recommender>
  );
}
