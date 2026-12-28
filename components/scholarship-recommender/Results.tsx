"use client";

import { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { GRID, GUTTER, ListTools, ListView, OUTLINED, SELECT, SelectBar, type View } from "@/components/college-recommender/Screens";
import { CTA, Picture } from "@/components/college-recommender/Wizard";
import type { ScholarshipRecommendation } from "@/services/api";
import ScholarshipCard, { awardOf } from "./ScholarshipCard";
import { placeName, type Answers } from "./steps";

/** Ready for WhatsApp, which most families use. */
const shareLink = (scholarships: ScholarshipRecommendation[]) =>
  `https://wa.me/?text=${encodeURIComponent(
    `My scholarship shortlist on StudSphere: ${scholarships.map((s, i) => `${i + 1}. ${s.title} (${awardOf(s)}${s.deadline && `, apply by ${s.deadline}`})`).join("; ")}`,
  )}`;

const ACCOUNT = "hidden h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4ff] lg:inline-flex";

export default function Results({
  answers, results, shortlist, view, signedIn, onView, onSelect, onToggle, onOpen, onRefine, onChangeCourse, onCompare, onLogin,
}: {
  answers: Answers;
  results: ScholarshipRecommendation[];
  shortlist: number[];
  view: View;
  signedIn: boolean;
  onView: (view: View) => void;
  onSelect: (ids: number[]) => void;
  onToggle: (id: number) => void;
  onOpen: (scholarship: ScholarshipRecommendation) => void;
  onRefine: () => void;
  onChangeCourse: () => void;
  onCompare: () => void;
  onLogin: () => void;
}) {
  const [find, setFind] = useState("");
  const [place, setPlace] = useState("");
  const [sort, setSort] = useState("match");
  const [showMisfits, setShowMisfits] = useState(false);
  const fitting = results.filter(({ fits }) => fits);
  const misfits = results.filter(({ fits }) => !fits);
  const picked = results.filter(({ id }) => shortlist.includes(id));
  const cards = (scholarships: ScholarshipRecommendation[]) => (
    <div className={GRID}>
      {scholarships.map((scholarship) => {
        const selected = shortlist.includes(scholarship.id);
        return (
          <ScholarshipCard
            key={scholarship.id}
            scholarship={scholarship}
            selected={selected}
            selectable={selected || scholarship.fits}
            bookmark={view !== "all"}
            onSelect={() => onToggle(scholarship.id)}
            onOpen={() => onOpen(scholarship)}
          />
        );
      })}
    </div>
  );

  if (view === "all") {
    const selected = picked.filter(({ fits }) => fits).length;
    return (
      <div className="flex min-h-[calc(100vh-149px)] flex-col bg-white">
        <section className={`${GUTTER} flex-1 pb-12 pt-6 sm:pt-9`}>
          <h1 className="text-balance text-[30px] font-bold leading-[1.2] tracking-[-0.03em] text-[#111827] sm:text-[40px]">
            {!fitting.length ? "No scholarship fits yet" : fitting[0].score >= 65 ? "Scholarships that fit you best" : "The closest scholarships for you"}
          </h1>
          <p className="mt-2 max-w-[96ch] text-[17px] leading-[26px] text-[#4b5563]">
            {fitting.length
              ? `For ${answers.level} level, ${/^Nepal/.test(placeName(answers)) ? "in " : ""}${placeName(answers) === "Abroad" ? "abroad" : placeName(answers)}. ${fitting.length} ${fitting.length === 1 ? "is" : "are"} open now. Select the ones you like to make a shortlist.`
              : "Change one answer and look again."}
          </p>
          <button type="button" onClick={onRefine} className={`${OUTLINED} mt-5 h-12 px-5 text-base`}>
            <SlidersHorizontal aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
            Refine your answers
          </button>
          {fitting.length ? cards(fitting) : (
            <div className="mt-7 flex flex-col items-center gap-3 rounded-xl border border-[#e5e7eb] px-6 pb-9 pt-8 text-center">
              <Picture name="finding-seek" className="h-60 max-w-[340px]" />
              <h2 className="text-[22px] font-bold leading-[30px] text-[#111827]">Nothing fits all your answers yet</h2>
              <p className="max-w-[48ch] text-base leading-[25px] text-[#4b5563]">
                Try another course or place. Your other answers stay as they are.
              </p>
              <button type="button" onClick={onChangeCourse} className={`${CTA} mt-2 h-[50px] px-7`}>Change my course</button>
            </div>
          )}
          {results.length > 0 && (
            <p className="mt-7 text-[15px] leading-[23px] text-[#4b5563]">
              The match score is our estimate from your answers. Always read the official notice before you apply.
            </p>
          )}
          {misfits.length > 0 && (
            <>
              <button type="button" aria-expanded={showMisfits} onClick={() => setShowMisfits(!showMisfits)} className={`${OUTLINED} mt-4 min-h-12 px-5 py-2 text-base`}>
                {showMisfits ? "Hide the ones that do not fit" : `Show ${misfits.length} that ${misfits.length === 1 ? "does" : "do"} not fit`}
              </button>
              {showMisfits && cards(misfits)}
            </>
          )}
        </section>
        {fitting.length > 0 && (
          <SelectBar
            selected={selected}
            total={fitting.length}
            onAll={() => onSelect(selected === fitting.length ? [] : [...new Set([...shortlist, ...fitting.map(({ id }) => id)])])}
            onShortlist={() => onView("shortlist")}
          />
        )}
      </div>
    );
  }

  const list = view === "shortlist" ? picked : fitting;
  const query = find.trim().toLowerCase();
  const bothPlaces = new Set(list.map(({ abroad }) => abroad)).size > 1;
  const shown = list
    .filter(({ abroad }) => !bothPlaces || !place || abroad === (place === "abroad"))
    .filter(({ title, provider, courses }) => `${title} ${provider} ${courses.join(" ")}`.toLowerCase().includes(query))
    .sort((a, b) => {
      if (sort === "name") return a.title.localeCompare(b.title);
      // A scholarship without a date goes last.
      return sort === "date" ? (a.days_left ?? Infinity) - (b.days_left ?? Infinity) || 0 : b.score - a.score;
    });

  return (
    <ListView
      noun="scholarship"
      view={view}
      empty={!list.length}
      picked={picked.length}
      share={shareLink(picked)}
      action={signedIn
        ? <Link href="/user/dashboard" className={ACCOUNT}>Open my dashboard</Link>
        : <button type="button" onClick={onLogin} className={ACCOUNT}>Save to my account</button>}
      onView={onView}
      onRefine={onRefine}
      onCompare={onCompare}
    >
      <ListTools noun="scholarship" find={find} onFind={setFind}>
        {bothPlaces && (
          <select aria-label="Place" value={place} onChange={(event) => setPlace(event.target.value)} className={`${SELECT} sm:w-45`}>
            <option value="">All places</option>
            <option value="nepal">In Nepal</option>
            <option value="abroad">Abroad</option>
          </select>
        )}
        <select aria-label="Sort scholarships" value={sort} onChange={(event) => setSort(event.target.value)} className={`${SELECT} sm:w-65`}>
          <option value="match">Sort by: Match %</option>
          <option value="date">Sort by: Last date</option>
          <option value="name">Sort by: Name</option>
        </select>
      </ListTools>
      {shown.length ? cards(shown) : (
        <p role="status" className="mt-7 text-base leading-[25px] text-[#4b5563]">
          {query ? `No scholarship matches “${find.trim()}”. Check the spelling, or search by provider.` : "No scholarship here is in that place."}
        </p>
      )}
    </ListView>
  );
}
