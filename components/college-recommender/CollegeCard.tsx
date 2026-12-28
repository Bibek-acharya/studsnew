"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { BadgeCheck, Banknote, Bookmark, Building2, ChevronDown, Clock, GraduationCap, MapPin, Sparkles, Star, type LucideIcon } from "lucide-react";
import CollegeLogo from "@/components/compare-colleges/CollegeLogo";
import { getImageUrl, type CollegeRecommendation } from "@/services/api";

export const feeText = ({ yearly_fee }: CollegeRecommendation) =>
  yearly_fee ? `Rs ${yearly_fee.toLocaleString("en-IN")}/year` : "Fee not listed";
export const logoOf = ({ logo }: CollegeRecommendation) => (logo ? getImageUrl(logo) : "");

export const PARTS = [
  ["course", "Course"], ["fees", "Fees"], ["place", "Place"], ["quality", "Quality"], ["type", "College type"], ["campus", "Campus"],
] as const;

export function FitBadge({ score }: { score: number }) {
  const [text, look] =
    score >= 85 ? ["Best fit", "bg-[#e3f5ea] text-[#11643a]"]
    : score >= 65 ? ["Medium fit", "bg-[#ffefb3] text-[#6b4a00]"]
    : ["Not a good fit", "bg-[#fde5e2] text-[#b42318]"];
  return <span className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold leading-5 ${look}`}>{text}</span>;
}

/** The name with its tick, which never wraps onto a line of its own. */
export function CollegeName({ college: { name, verified } }: { college: CollegeRecommendation }) {
  if (!verified) return name;
  const last = name.lastIndexOf(" ") + 1;
  return (
    <>
      {name.slice(0, last)}
      <span className="whitespace-nowrap">
        {name.slice(last)}
        <BadgeCheck role="img" aria-label="Verified" className="ml-1.5 inline-block h-5 w-5 fill-brand-blue align-[-4px] text-white" />
      </span>
    </>
  );
}

export function Fact({ icon: Icon, look = "text-[#1f2937] font-semibold", children }: { icon: LucideIcon; look?: string; children: ReactNode }) {
  return (
    <span className={`flex min-w-0 items-center gap-2.5 text-[15px] leading-[22px] ${look}`}>
      <Icon aria-hidden="true" className={`h-[18px] w-[18px] shrink-0 ${look.includes("brand") ? "" : "text-[#8b93a1]"}`} strokeWidth={1.8} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </span>
  );
}

export const scoresOf = ({ breakdown }: CollegeRecommendation) => PARTS.map(([key, label]) => [label, breakdown[key]] as const);

export function ScoreBars({ scores }: { scores: (readonly [string, number | null])[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {scores.map(([label, score]) => (
        <li key={label} className="grid grid-cols-[96px_minmax(0,1fr)_60px] items-center gap-3 text-[15px] leading-[22px]">
          <span className="font-medium text-[#4b5563]">{label}</span>
          <span aria-hidden="true" className="h-2.5 rounded-r-[5px] bg-[#e9ebef]">
            <span className="block h-2.5 rounded-r-[5px] bg-brand-blue" style={{ width: `${score ?? 0}%` }} />
          </span>
          <span className={`text-right ${score === null ? "text-sm text-[#5b6472]" : "font-semibold text-[#111827]"}`}>
            {score === null ? "No data" : `${score}%`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A result with its match, which opens to show the scores. */
export function MatchCard({
  name, title = name, logo, facts, score, scores, note, selected, selectable = true, bookmark, onSelect, onOpen,
}: {
  name: string;
  title?: ReactNode;
  logo: ReactNode;
  facts: ReactNode;
  score: number;
  scores: (readonly [string, number | null])[];
  /** Under the scores. */
  note: ReactNode;
  selected: boolean;
  selectable?: boolean;
  /** The list view saves with a bookmark; the results grid selects with a checkbox. */
  bookmark: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`min-w-0 overflow-hidden rounded-xl border bg-white ${selected && !bookmark ? "border-brand-blue ring-1 ring-brand-blue" : "border-[#dfe2e7]"}`}>
      <div className="px-4 pb-[22px] pt-6 sm:px-6">
        <div className="flex min-h-[52px] items-center gap-3.5">
          {logo}
          <h2 className="min-w-0 flex-1 text-base font-bold leading-[1.32] tracking-[-0.01em] text-[#111827] lg:text-[17px]">
            <button type="button" onClick={onOpen} className="text-left hover:text-brand-blue">
              {title}
            </button>
          </h2>
          {!selectable ? null : bookmark ? (
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`Shortlist ${name}`}
              onClick={onSelect}
              className="-mr-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-brand-blue hover:bg-[#f3f4f6]"
            >
              <Bookmark aria-hidden="true" className={`h-6 w-6 ${selected ? "fill-current" : ""}`} strokeWidth={1.8} />
            </button>
          ) : (
            <label className="-mr-2.5 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-[#f3f4f6]">
              <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select ${name}`} className="h-[22px] w-[22px] cursor-pointer accent-brand-blue" />
            </label>
          )}
        </div>
        {open ? (
          <div className="mt-5">
            <ScoreBars scores={scores} />
            {note}
          </div>
        ) : facts}
        {bookmark && (
          <button type="button" onClick={onOpen} className="mt-5 h-12 w-full rounded-[10px] border border-[#c3c7d0] text-base font-semibold text-[#1f2937] hover:bg-[#f9fafb]">
            Full details
          </button>
        )}
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${score}% overall match for ${name}, ${open ? "hide" : "show"} the scores`}
        onClick={() => setOpen(!open)}
        className="flex h-14 w-full items-center gap-2.5 bg-[#f9fafb] px-4 text-left text-base font-bold text-brand-blue hover:bg-[#f3f4f6] sm:px-6"
      >
        <Sparkles aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={1.8} />
        <span className="min-w-0 flex-1 whitespace-nowrap">
          {score}% <span className="hidden xl:inline">overall </span>match
        </span>
        <FitBadge score={score} />
        <ChevronDown aria-hidden="true" className={`h-[18px] w-[18px] shrink-0 text-[#6b7280] ${open ? "rotate-180" : ""}`} />
      </button>
    </article>
  );
}

export default function CollegeCard({ college, ...card }: { college: CollegeRecommendation } & Pick<ComponentProps<typeof MatchCard>, "selected" | "bookmark" | "onSelect" | "onOpen">) {
  const checks = college.reasons.filter((reason) => !reason.ok).length;
  return (
    <MatchCard
      {...card}
      name={college.name}
      title={<CollegeName college={college} />}
      logo={<CollegeLogo src={logoOf(college)} name={college.name} className="h-[52px] w-14 xl:w-16" initialsClassName="h-[52px] w-14 text-lg" />}
      score={college.match_score}
      scores={scoresOf(college)}
      note={
        <p className="mt-4 text-[15px] font-semibold leading-[22px] text-[#1f2937]">
          {checks ? `${checks} ${checks === 1 ? "thing" : "things"} to check` : "Fits everything you asked for"}
        </p>
      }
      facts={
        <>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Fact icon={Building2} look="font-semibold text-brand-blue">{college.type || "Type not listed"}</Fact>
            <Fact icon={MapPin} look="text-[#4b5563]">{college.location || "Not listed"}</Fact>
          </div>
          <div className="mt-[18px] grid grid-cols-2 gap-x-3 gap-y-3.5 border-t border-[#eceef1] pt-[18px]">
            <Fact icon={Banknote}>{feeText(college)}</Fact>
            <Fact icon={Clock}>{college.class_time || "Time not listed"}</Fact>
            <Fact icon={Star}>{college.reviews ? `${college.rating.toFixed(1)} (${college.reviews})` : "No reviews yet"}</Fact>
            <Fact icon={GraduationCap}>{college.course}</Fact>
          </div>
        </>
      }
    />
  );
}
