"use client";

import { useState, type ReactNode } from "react";
import { FitBadge } from "@/components/college-recommender/CollegeCard";
import { ACTION, Box, Fit, LINE, SaveButton, Tabs } from "@/components/college-recommender/CollegePanel";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import type { ScholarshipRecommendation } from "@/services/api";
import { awardOf, daysLeft, isSoon, Monogram, NEEDS, scoresOf } from "./ScholarshipCard";
import type { Answers } from "./steps";

const TABS = ["Overview", "Who can apply", "How to apply", "Papers"] as const;

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={`${LINE} grid grid-cols-[104px_minmax(0,1fr)] gap-4 py-3 text-[15px] leading-[22px] sm:grid-cols-[170px_minmax(0,1fr)]`}>
    <span className="font-medium text-[#4b5563]">{label}</span>
    <span className="min-w-0 font-semibold text-[#111827] [overflow-wrap:anywhere]">{children}</span>
  </div>
);
const Text = ({ children }: { children: ReactNode }) => (
  <p className={`${LINE} whitespace-pre-line py-3.5 text-[15px] leading-6 text-[#1f2937] [overflow-wrap:anywhere]`}>{children}</p>
);

export default function ScholarshipPanel({
  scholarship, answers, saved, papers, onPapers, onSave, onClose,
}: {
  scholarship: ScholarshipRecommendation;
  answers: Answers;
  saved: boolean;
  /** The papers the student already has. */
  papers: string[];
  onPapers: (papers: string[]) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const s = scholarship;
  const documents = [...new Set(s.documents)];
  const isReady = (need: (typeof s.needs)[number]) =>
    need === "english" ? answers.english === "have" || answers.english === "can" : answers.will.includes(need);
  // Providers type the address, so anything but a web link is left out.
  const official = /^https?:\/\//i.test(s.apply_link);

  return (
    <DialogShell
      size="side"
      titleId="scholarship-panel-title"
      onClose={onClose}
      title={
        <div className="flex items-start gap-4">
          <Monogram scholarship={s} className="h-14 w-14 text-lg" />
          <div className="min-w-0 flex-1">
            <h2 id="scholarship-panel-title" className="text-[19px] font-bold leading-[1.3] tracking-[-0.02em] text-[#111827] sm:text-[22px]">{s.title}</h2>
            <p className="mb-2 mt-0.5 text-[15px] leading-[22px] text-[#4b5563]">{s.provider || "Provider not listed"}</p>
            <FitBadge score={s.score} />
          </div>
        </div>
      }
      footer={
        <>
          <SaveButton saved={saved} onSave={onSave} />
          <a
            href={official ? s.apply_link : `/scholarship-finder/${s.slug || s.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${ACTION} bg-brand-blue font-bold text-white hover:bg-brand-hover`}
          >
            {official ? "Open official page" : "Open on StudSphere"}
          </a>
        </>
      }
    >
      <Tabs names={TABS} tab={tab} onTab={setTab} />
      {tab === "Overview" && (
        <>
          <Fit score={s.score} scores={scoresOf(s)} reasons={s.reasons} />
          <Box head="At a glance">
            <Row label="You get">{awardOf(s)}</Row>
            <Row label="Last date">
              {s.deadline || "Not listed"}
              {s.days_left !== null && <span className={`block text-sm ${isSoon(s) ? "text-[#b42318]" : "font-medium text-[#5b6472]"}`}>{daysLeft(s.days_left)}</span>}
            </Row>
            <Row label="Study in">{s.place}</Row>
            {s.degree_level && <Row label="Level">{s.degree_level}</Row>}
            <Row label="Courses">{s.open_to_all ? "All courses" : s.courses.join(", ")}</Row>
            {s.seats > 0 && <Row label="Seats">{s.seats}</Row>}
            <Row label="Given by">{s.provider || "Not listed"}</Row>
          </Box>
          {s.about && <Box head="About it"><Text>{s.about}</Text></Box>}
        </>
      )}
      {tab === "Who can apply" && (
        <>
          <Box head="The rules">
            {s.rules.length ? s.rules.map((rule) => <Text key={rule}>{rule}</Text>) : <Text>The provider lists no rules here. Read the official notice.</Text>}
          </Box>
          <Box head="What you do">
            {s.needs.length ? s.needs.map((need) => (
              <Row key={need} label={NEEDS[need]}>
                {isReady(need) ? "You are ready for this" : <span className="text-[#a14a00]">You did not choose this yet</span>}
              </Row>
            )) : <Row label="Exam or interview">None listed</Row>}
          </Box>
        </>
      )}
      {tab === "How to apply" && (
        <>
          <Box head="Dates">
            {s.dates.map((item, i) => {
              const name = item.title || item.event || "Date";
              return <Row key={i} label={name}>{item.date || item.description || "Not listed"}</Row>;
            })}
            {!s.dates.some(({ title, event }) => /deadline|last date/i.test(`${title} ${event}`)) && <Row label="Last date">{s.deadline || "Not listed"}</Row>}
          </Box>
          <Box head="Steps">
            {s.steps.length ? (
              <ol>
                {s.steps.map(({ title, description }, i) => (
                  <li key={i} className={`${LINE} flex gap-3.5 py-3.5 text-[15px] leading-[22px]`}>
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#eef0ff] text-[13px] font-bold text-brand-blue">{i + 1}</span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {title && <strong className="block font-bold text-[#111827]">{title}</strong>}
                      {description && <span className="text-[#4b5563]">{description}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            ) : <Text>The provider lists no steps here. Read the official notice.</Text>}
          </Box>
        </>
      )}
      {tab === "Papers" && (
        <Box head="Papers you will likely need" sub={documents.length ? `${documents.filter((d) => papers.includes(d)).length} of ${documents.length} ready` : undefined}>
          {documents.length ? documents.map((name) => (
            <label key={name} className={`${LINE} flex min-h-12 cursor-pointer items-center gap-3.5 py-3 text-[15px] leading-[22px] text-[#1f2937] hover:bg-[#f9fafb]`}>
              <input
                type="checkbox"
                checked={papers.includes(name)}
                onChange={() => onPapers(papers.includes(name) ? papers.filter((other) => other !== name) : [...papers, name])}
                className="h-5 w-5 shrink-0 accent-brand-blue"
              />
              {name}
            </label>
          )) : <Text>The provider lists no papers here. Read the official notice.</Text>}
        </Box>
      )}
    </DialogShell>
  );
}
