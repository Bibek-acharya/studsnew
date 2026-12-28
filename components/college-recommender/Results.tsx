"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { CollegeRecommendation } from "@/services/api";
import CollegeCard from "./CollegeCard";
import { GRID, GUTTER, ListTools, ListView, OUTLINED, SELECT, SelectBar, type View } from "./Screens";
import { budgetText, fieldName, MAX_BUDGET, placeName, whyClosed, type Answers } from "./steps";
import { CTA, Picture } from "./Wizard";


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
          <SelectBar
            selected={picked.length}
            total={results.length}
            onAll={() => onSelect(allOn ? [] : results.map((college) => college.id))}
            onShortlist={() => onView("shortlist")}
          />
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

  return (
    <ListView
      noun="college"
      view={view}
      empty={!list.length}
      picked={picked.length}
      share={shareLink(picked)}
      onView={onView}
      onRefine={onRefine}
      onCompare={onCompare}
    >
      <ListTools noun="college" find={find} onFind={setFind}>
        <select aria-label="Sort colleges" value={sort} onChange={(event) => setSort(event.target.value)} className={`${SELECT} sm:w-65`}>
          <option value="match">Sort by: Match %</option>
          <option value="fee">Sort by: Lowest fee</option>
          <option value="name">Sort by: Name</option>
        </select>
      </ListTools>
      {shown.length ? (
        <div className={GRID}>{cards(shown)}</div>
      ) : (
        <p role="status" className="mt-7 text-base leading-[25px] text-[#4b5563]">
          No college matches “{find.trim()}”. Check the spelling, or search by district.
        </p>
      )}
    </ListView>
  );
}
