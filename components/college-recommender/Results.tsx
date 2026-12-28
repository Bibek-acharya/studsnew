"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Search, Share2, SlidersHorizontal } from "lucide-react";
import type { CollegeRecommendation } from "@/services/api";
import CollegeCard from "./CollegeCard";
import { budgetText, fieldName, MAX_BUDGET, placeName, whyClosed, type Answers } from "./steps";
import { CTA, Picture } from "./Wizard";

export type View = "all" | "recommended" | "shortlist";

const GUTTER = "mx-auto w-full max-w-350 px-3 xs:px-4 sm:px-6 lg:px-8";
const GRID = "mt-7 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3";
/** Sits above the phone's tab bar, which is 64px high. */
const BAR = "sticky bottom-16 z-20 border-t border-[#dfe2e7] bg-white md:bottom-0";
const OUTLINED = "inline-flex items-center gap-2.5 rounded-[10px] border border-[#c3c7d0] bg-white font-semibold text-[#1f2937] hover:bg-[#f9fafb]";

/** Ready for WhatsApp, which most families use. */
const shareLink = (colleges: CollegeRecommendation[]) =>
  `https://wa.me/?text=${encodeURIComponent(
    `My college shortlist on StudSphere: ${colleges.map((c, i) => `${i + 1}. ${c.name} (${c.match_score}% match, ${c.course})`).join("; ")}`,
  )}`;

export default function Results({
  answers, results, shortlist, view, onView, onSelect, onOpen, onRefine, onChangeCourse, onCompare,
}: {
  answers: Answers;
  results: CollegeRecommendation[];
  shortlist: number[];
  view: View;
  onView: (view: View) => void;
  onSelect: (ids: number[]) => void;
  onOpen: (college: CollegeRecommendation) => void;
  onRefine: () => void;
  onChangeCourse: () => void;
  onCompare: () => void;
}) {
  const [find, setFind] = useState("");
  const [sort, setSort] = useState("match");
  const picked = results.filter((college) => shortlist.includes(college.id));
  const cards = (colleges: CollegeRecommendation[]) => colleges.map((college) => {
    const selected = shortlist.includes(college.id);
    return (
      <CollegeCard
        key={college.id}
        college={college}
        selected={selected}
        bookmark={view !== "all"}
        onSelect={() => onSelect(selected ? shortlist.filter((id) => id !== college.id) : [...shortlist, college.id])}
        onOpen={() => onOpen(college)}
      />
    );
  });

  if (view === "all") {
    const why = whyClosed(answers);
    const course = fieldName(answers) || `${answers.level} level`;
    const budget = answers.budget >= MAX_BUDGET ? budgetText(MAX_BUDGET) : `up to ${budgetText(answers.budget)}`;
    // Another province scores 10 at most, so this means none is where the student asked.
    const elsewhere = answers.province !== "any" && results.every(({ breakdown }) => (breakdown.place ?? 0) <= 10);
    const allOn = picked.length === results.length;
    return (
      <div className="flex min-h-[calc(100vh-149px)] flex-col bg-white">
        <section className={`${GUTTER} flex-1 pb-12 pt-6 sm:pt-9`}>
          <h1 className="text-balance text-[30px] font-bold leading-[1.2] tracking-[-0.03em] text-[#111827] sm:text-[40px]">
            {!results.length ? "No college fits yet" : results[0].match_score >= 65 ? "Colleges that fit you best" : "The closest colleges for you"}
          </h1>
          <p className="mt-2 max-w-[96ch] text-[17px] leading-[26px] text-[#4b5563]">
            {results.length
              ? `For ${course}, ${budget} a year, in ${placeName(answers)}. Select the ones you like to make a shortlist.`
              : "Change one answer and look again."}
          </p>
          <button type="button" onClick={onRefine} className={`${OUTLINED} mt-5 h-12 px-5 text-base`}>
            <SlidersHorizontal aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
            Refine your answers
          </button>
          {results.length ? (
            <>
              {elsewhere && (
                <p className="mt-5 rounded-[10px] bg-[#f3f4f6] px-[18px] py-3.5 text-[15px] leading-[23px] text-[#1f2937]">
                  No college on this list is in {answers.province} Province yet. These are the closest matches.
                </p>
              )}
              <div className={GRID}>{cards(results)}</div>
            </>
          ) : (
            <div className="mt-7 flex flex-col items-center gap-3 rounded-xl border border-[#e5e7eb] px-6 pb-9 pt-8 text-center">
              <Picture name="finding-seek" className="h-60 max-w-[340px]" />
              <h2 className="text-[22px] font-bold leading-[30px] text-[#111827]">
                {why ? "You cannot apply for this yet" : "No college here teaches that yet"}
              </h2>
              <p className="max-w-[48ch] text-base leading-[25px] text-[#4b5563]">
                {why || "Try another course or level. Your other answers stay as they are."}
              </p>
              <button type="button" onClick={onChangeCourse} className={`${CTA} mt-2 h-[50px] px-7`}>Change my course</button>
            </div>
          )}
        </section>
        {results.length > 0 && (
          <div className={BAR}>
            <div className={`${GUTTER} flex min-h-20 items-center justify-between gap-3 py-3`}>
              <label className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3.5 gap-y-0.5 text-base font-bold text-[#111827]">
                Select all
                <input
                  type="checkbox"
                  checked={allOn}
                  onChange={() => onSelect(allOn ? [] : results.map((college) => college.id))}
                  className="h-[22px] w-[22px] cursor-pointer accent-brand-blue"
                />
                <span aria-live="polite" className="text-[15px] font-medium text-[#4b5563]">({picked.length}/{results.length} selected)</span>
              </label>
              <button type="button" onClick={() => onView("shortlist")} className={`${CTA} h-13 shrink-0 px-[18px] sm:px-7`}>View shortlist</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const list = view === "shortlist" ? picked : results;
  const query = find.trim().toLowerCase();
  const shown = list
    .filter(({ name, location, course }) => `${name} ${location} ${course}`.toLowerCase().includes(query))
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      // A college that lists no fee goes last.
      return sort === "fee" ? (a.yearly_fee || Infinity) - (b.yearly_fee || Infinity) || 0 : b.match_score - a.match_score;
    });
  const canCompare = picked.length === 2 || picked.length === 3;

  return (
    <div className="flex min-h-[calc(100vh-149px)] flex-col bg-white">
      <div className="border-b border-[#dfe2e7]">
        <div className={`${GUTTER} flex items-end justify-between gap-x-6`}>
          <div className="no-scrollbar flex min-w-0 gap-6 overflow-x-auto sm:gap-10">
            {([["recommended", <>Recommended<span className="hidden sm:inline"> Colleges</span></>], ["shortlist", `Your Shortlist (${picked.length})`]] as const).map(([key, text]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => onView(key)}
                className={`h-16 shrink-0 whitespace-nowrap border-b-[3px] pt-[3px] text-[15px] font-bold sm:text-[17px] ${view === key ? "border-brand-blue text-brand-blue" : "border-transparent text-[#4b5563] hover:text-[#111827]"}`}
              >
                {text}
              </button>
            ))}
          </div>
          <button type="button" aria-label="Refine your answers" onClick={onRefine} className="-mr-3 mb-2.5 inline-flex h-11 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-[15px] font-semibold text-[#1f2937] hover:bg-[#f3f4f6]">
            <SlidersHorizontal aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span className="hidden lg:inline">Refine your answers</span>
          </button>
        </div>
      </div>
      <section className={`${GUTTER} flex-1 pb-12 pt-5 sm:pt-7`}>
        <h1 className="sr-only">{view === "shortlist" ? "Your shortlist" : "Recommended colleges"}</h1>
        {list.length ? (
          <>
            <div className="flex flex-col gap-4 sm:flex-row">
              <label className="flex h-[54px] min-w-0 flex-1 shrink-0 items-center gap-3 rounded-[10px] border border-[#c3c7d0] px-[18px] focus-within:border-brand-blue sm:shrink">
                <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#6b7280]" strokeWidth={1.8} />
                <input
                  type="search"
                  aria-label="Search for colleges"
                  placeholder="Search for colleges"
                  value={find}
                  onChange={(event) => setFind(event.target.value)}
                  className="h-[50px] min-w-0 flex-1 bg-transparent text-base text-[#111827] outline-none"
                />
              </label>
              <select
                aria-label="Sort colleges"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-[54px] w-full rounded-[10px] border border-[#c3c7d0] bg-white px-[18px] text-base font-semibold text-[#111827] sm:w-65"
              >
                <option value="match">Sort by: Match %</option>
                <option value="fee">Sort by: Lowest fee</option>
                <option value="name">Sort by: Name</option>
              </select>
            </div>
            {shown.length ? (
              <div className={GRID}>{cards(shown)}</div>
            ) : (
              <p role="status" className="mt-7 text-base leading-[25px] text-[#4b5563]">
                No college matches “{find.trim()}”. Check the spelling, or search by district.
              </p>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2.5 py-14 text-center">
            <Bookmark aria-hidden="true" className="h-11 w-11 text-brand-blue" strokeWidth={1.6} />
            <h2 className="mt-1.5 text-[22px] font-bold leading-[30px] text-[#111827]">Your shortlist is empty</h2>
            <p className="max-w-[44ch] text-base leading-[25px] text-[#4b5563]">Press the bookmark on a college to save it here.</p>
            <button type="button" onClick={() => onView("recommended")} className={`${CTA} mt-3 h-[50px] px-7`}>See recommended colleges</button>
          </div>
        )}
      </section>
      {view === "shortlist" && picked.length > 0 && (
        <div className={BAR}>
          <div className={`${GUTTER} flex min-h-20 items-center justify-between gap-3 py-3`}>
            <p aria-live="polite" className="text-[15px] font-bold leading-[23px] text-[#111827] sm:text-base">
              {picked.length === 1 ? "Add 1 more college to compare" : canCompare ? `${picked.length} colleges in your shortlist` : "Keep 2 or 3 to compare"}
            </p>
            <div className="flex shrink-0 gap-3">
              <Link href={shareLink(picked)} target="_blank" rel="noopener" aria-label="Share with family" className={`${OUTLINED} h-13 px-[18px] text-base`}>
                <Share2 aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
                <span className="hidden lg:inline">Share with family</span>
              </Link>
              <button type="button" disabled={!canCompare} onClick={onCompare} className={`${CTA} h-13 px-[18px] sm:px-7`}>
                Compare<span className="hidden sm:inline"> side by side</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
