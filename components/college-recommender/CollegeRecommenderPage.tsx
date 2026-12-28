"use client";

import { useState } from "react";
import Link from "next/link";
import AskCollegeDialog from "@/components/compare-colleges/AskCollegeDialog";
import CollegeLogo from "@/components/compare-colleges/CollegeLogo";
import type { CompareCollege } from "@/components/compare-colleges/compareData";
import { setSaved } from "@/components/compare-colleges/useSavedColleges";
import { apiService, type CollegeRecommendation } from "@/services/api";
import { feeText, logoOf } from "./CollegeCard";
import CollegePanel from "./CollegePanel";
import Recommender from "./Recommender";
import Results from "./Results";
import { CompareTable } from "./Screens";
import { answer, START, stepsFor, STORAGE_KEY, toRequest, type Answers } from "./steps";
import { useRecommender } from "./useRecommender";
import { CTA } from "./Wizard";

const LOGIN = `/login?redirect=${encodeURIComponent("/college-recommender?view=shortlist")}`;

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

export default function CollegeRecommenderPage({ prefill, openShortlist }: { prefill: Partial<Answers>; openShortlist: boolean }) {
  const [asking, setAsking] = useState<CompareCollege | null>(null);
  const flow = useRecommender<Answers, CollegeRecommendation>({
    storageKey: STORAGE_KEY, noun: "colleges", blank: START, prefill, stepsFor, openShortlist,
    load: async (answers) => (await apiService.getCollegeRecommenderRecommendations(toRequest(answers))).data.recommendations ?? [],
    save: (colleges, on) => setSaved(colleges.map(({ id, institution_id = 0 }) => ({ id, institutionId: institution_id })), on),
  });
  const { answers, dialog, setDialog, picked, shortlist, steps, close } = flow;

  return (
    <Recommender
      flow={flow}
      answer={answer}
      intro={{
        title: "Find the right college for you",
        text: "Tell us your marks, your budget and your goal. We will match you with colleges you can join in Nepal.",
        picture: "finding-seek",
      }}
      finish="Find my colleges"
      loading="Checking colleges against your answers"
      login={{
        text: "Log in to save your shortlist to your account and ask colleges about admission. Your answers stay as they are.",
        href: LOGIN,
      }}
      dialogs={
        <>
          {dialog?.type === "details" && (
            <CollegePanel
              result={dialog.item}
              saved={shortlist.includes(dialog.item.id)}
              onSave={() => flow.toggle(dialog.item.id)}
              onAsk={(college) => {
                setDialog(flow.isAuthenticated ? null : { type: "login" });
                if (flow.isAuthenticated) setAsking(college);
              }}
              onClose={close}
            />
          )}
          {asking && <AskCollegeDialog college={asking} onClose={() => setAsking(null)} />}
          {dialog?.type === "compare" && (
            <CompareTable
              items={picked}
              head={(college) => (
                <>
                  <CollegeLogo src={logoOf(college)} name={college.name} className="mb-2 h-14 w-25 object-left" initialsClassName="mb-2 h-14 w-16 text-xl" />
                  {college.name}
                </>
              )}
              rows={COMPARED}
              onClose={close}
            >
              <Link
                href={`/compare-colleges/result?${picked.map(({ id }, i) => `college${i + 1}=${id}`).join("&")}`}
                className={`${CTA} grid h-[50px] shrink-0 place-items-center`}
              >
                Open the full comparison
              </Link>
            </CompareTable>
          )}
        </>
      }
    >
      <Results
        answers={answers}
        results={flow.results}
        shortlist={shortlist}
        view={flow.view}
        onView={flow.show}
        onSelect={flow.select}
        onOpen={(college) => setDialog({ type: "details", item: college })}
        onRefine={() => setDialog({ type: "refine" })}
        onChangeCourse={() => flow.edit(steps.findIndex(({ name }) => name === "Course"))}
        onCompare={() => setDialog({ type: "compare" })}
      />
    </Recommender>
  );
}
