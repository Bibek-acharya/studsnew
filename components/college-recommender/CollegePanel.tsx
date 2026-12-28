"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, Bookmark, Star, TriangleAlert } from "lucide-react";
import CollegeLogo from "@/components/compare-colleges/CollegeLogo";
import { CellView, collegePath } from "@/components/compare-colleges/CompareTable";
import { levelOf, loadComparison, type CompareCollege } from "@/components/compare-colleges/compareData";
import { buildSections, type Section } from "@/components/compare-colleges/compareTables";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import type { CollegeRecommendation } from "@/services/api";
import { CollegeName, FitBadge, logoOf, ScoreBars, scoresOf } from "./CollegeCard";

const TABS = ["Overview", "Courses", "Admission", "Facilities", "Reviews"] as const;
type Tab = (typeof TABS)[number];
export const LINE = "border-t border-[#e9ebef] px-[18px]";
export const ACTION = "flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-[10px] px-2 py-1.5 text-center text-sm leading-5 sm:text-[15px]";

export function Box({ head, sub, children }: { head: string; sub?: string; children: ReactNode }) {
  return (
    <section className="shrink-0 overflow-hidden rounded-xl border border-[#dfe2e7]">
      <h3 className="bg-[#f3f4f6] px-[18px] py-[11px] text-[15px] font-bold leading-[22px] text-[#111827]">
        {head}
        {sub && <span className="ml-2 text-sm font-medium text-[#5b6472]">{sub}</span>}
      </h3>
      {children}
    </section>
  );
}

/** One college's part of the comparison tables. */
const Sections = ({ sections, college }: { sections: Section[]; college: CompareCollege }) =>
  sections.map(({ head, sub, rows }, i) => (
    <Box key={head ?? i} head={head ?? "At a glance"} sub={sub}>
      {rows.map((row) => (
        <div key={row.label} className={`${LINE} grid grid-cols-[104px_minmax(0,1fr)] gap-4 py-3 text-[15px] leading-[22px] sm:grid-cols-[170px_minmax(0,1fr)]`}>
          <span className="font-medium text-[#4b5563]">{row.label}</span>
          <span className="min-w-0"><CellView cell={row.cells[0]} college={college} onPhoto={(url) => window.open(url, "_blank", "noopener")} /></span>
        </div>
      ))}
    </Box>
  ));

const ENTRY = {
  yes: ["You can apply", "text-[#111827]"],
  check: ["Check the entry rule with the college", "text-[#a14a00]"],
  no: ["You do not meet the entry rule", "text-[#a14a00]"],
} as const;

function Courses({ result, college }: { result: CollegeRecommendation; college: CompareCollege }) {
  // The student's own level first, with the best course on top.
  const programs = [...college.programs].sort((a, b) => Number(b.name === result.course) - Number(a.name === result.course));
  const levels = [...new Set([levelOf("", result.course), ...programs.map((p) => p.level)])];
  return levels.map((level) => {
    const shown = programs.filter((p) => p.level === level);
    return shown.length > 0 && (
      <Box key={level} head={level === "Other" ? "Other courses" : `${level} courses`}>
        {shown.map((program) => {
          const entry = result.courses.find((course) => course.name === program.name)?.can_apply;
          return (
            <div key={program.key} className={`${LINE} flex justify-between gap-4 py-[13px] text-[15px] leading-[22px]`}>
              <span className="min-w-0">
                <strong className="font-bold text-[#111827]">{program.name}</strong>
                {program.duration && <span className="mt-0.5 block text-sm leading-[21px] text-[#4b5563]">{program.duration}</span>}
                {program.name === result.course && <span className="mt-0.5 block text-sm font-semibold leading-[21px] text-brand-blue">Best for you</span>}
                {entry && <span className={`mt-0.5 block text-sm font-semibold leading-[21px] ${ENTRY[entry][1]}`}>{ENTRY[entry][0]}</span>}
              </span>
              <span className="shrink-0 text-right font-semibold text-[#111827]">
                {program.fee || <span className="font-medium text-[#5b6472]">Fee not listed</span>}
                {program.seats > 0 && <span className="mt-0.5 block text-sm font-normal leading-[21px] text-[#4b5563]">{program.seats} seats</span>}
              </span>
            </div>
          );
        })}
      </Box>
    );
  });
}

export function Fit({ score, scores, reasons }: {
  score: number;
  scores: ComponentProps<typeof ScoreBars>["scores"];
  reasons: CollegeRecommendation["reasons"];
}) {
  return (
    <Box head="How it fits you" sub={`${score}% overall match`}>
      <div className={`${LINE} py-4`}><ScoreBars scores={scores} /></div>
      <ul className={`${LINE} flex flex-col gap-2.5 py-3.5`}>
        {reasons.map(({ ok, text }) => (
          <li key={text} className="flex gap-2.5 text-[15px] leading-[22px] text-[#1f2937]">
            {ok
              ? <Award aria-hidden="true" className="mt-px h-5 w-4 shrink-0 text-brand-blue" />
              : <TriangleAlert aria-label="To check:" role="img" className="mt-px h-5 w-4 shrink-0 text-[#a14a00]" />}
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </Box>
  );
}

export function Tabs<T extends string>({ names, tab, onTab }: { names: readonly T[]; tab: T; onTab: (tab: T) => void }) {
  return (
    <div className="no-scrollbar sticky -top-5 z-10 -mx-5 -mt-5 flex shrink-0 gap-3.5 overflow-x-auto border-b border-[#dfe2e7] bg-white px-5 sm:-mx-6 sm:gap-7 sm:px-6">
      {names.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={tab === name}
          onClick={() => onTab(name)}
          className={`h-12 shrink-0 border-b-[3px] pt-[3px] text-sm font-semibold sm:text-[15px] ${tab === name ? "border-brand-blue text-brand-blue" : "border-transparent text-[#4b5563] hover:text-[#111827]"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function SaveButton({ saved, onSave }: { saved: boolean; onSave: () => void }) {
  return (
    <button type="button" aria-pressed={saved} onClick={onSave} className={`${ACTION} border border-[#c3c7d0] font-semibold text-[#1f2937] hover:bg-[#f9fafb]`}>
      <Bookmark aria-hidden="true" className={`h-5 w-5 shrink-0 ${saved ? "fill-brand-blue text-brand-blue" : ""}`} />
      {saved ? "In your shortlist" : "Add to shortlist"}
    </button>
  );
}

export default function CollegePanel({
  result, saved, onSave, onAsk, onClose,
}: {
  result: CollegeRecommendation;
  saved: boolean;
  onSave: () => void;
  onAsk: (college: CompareCollege) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("Overview");
  const { data: college, isError } = useQuery({
    queryKey: ["recommended-college", result.id],
    queryFn: async () => (await loadComparison([result.id]))[0],
  });

  const body = () => {
    if (!college) {
      return (
        <p role={isError ? "alert" : "status"} className="py-6 text-[15px] text-[#4b5563]">
          {isError ? "Could not load this college. Please try again." : "Loading..."}
        </p>
      );
    }
    switch (tab) {
      case "Overview":
        return <Sections college={college} sections={buildSections("overview", [college]).filter((s) => s.head === "About the college")} />;
      case "Courses":
        return <Courses result={result} college={college} />;
      case "Admission":
        return <Sections college={college} sections={buildSections("admission", [college], { program: college.programs.find((p) => p.name === result.course)?.key })} />;
      case "Facilities":
        return <Sections college={college} sections={buildSections("facilities", [college])} />;
      case "Reviews":
        return <Sections college={college} sections={buildSections("reviews", [college])} />;
    }
  };

  return (
    <DialogShell
      size="side"
      titleId="college-panel-title"
      onClose={onClose}
      title={
        <div className="flex items-start gap-4">
          <CollegeLogo src={logoOf(result)} name={result.name} className="h-[68px] w-18 object-left sm:w-26" initialsClassName="h-[60px] w-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h2 id="college-panel-title" className="text-[19px] font-bold leading-[1.3] tracking-[-0.02em] text-[#111827] sm:text-[22px]">
              <CollegeName college={result} />
            </h2>
            <p className="mt-0.5 text-[15px] leading-[22px] text-[#4b5563]">{result.location || "Location not listed"}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] leading-[22px] text-[#4b5563]">
              <span className="flex items-center gap-1.5">
                <Star aria-hidden="true" className="h-4 w-4 fill-[#f5b301] text-[#f5b301]" />
                {result.reviews ? `${result.rating.toFixed(1)} (${result.reviews})` : "No reviews yet"}
              </span>
              <FitBadge score={result.match_score} />
            </p>
          </div>
        </div>
      }
      footer={
        <>
          <SaveButton saved={saved} onSave={onSave} />
          {/* Messages go to the college's own account, so a college without one gets its page instead. */}
          {result.institution_id ? (
            <button type="button" disabled={!college} onClick={() => college && onAsk(college)} className={`${ACTION} bg-brand-blue font-bold text-white hover:bg-brand-hover disabled:opacity-60`}>
              Ask about admission
            </button>
          ) : (
            <Link href={collegePath({ id: result.id, institutionId: 0, name: result.name })} className={`${ACTION} bg-brand-blue font-bold text-white hover:bg-brand-hover`}>
              View college page
            </Link>
          )}
        </>
      }
    >
      <Tabs names={TABS} tab={tab} onTab={setTab} />
      {tab === "Overview" && <Fit score={result.match_score} scores={scoresOf(result)} reasons={result.reasons} />}
      {body()}
    </DialogShell>
  );
}
