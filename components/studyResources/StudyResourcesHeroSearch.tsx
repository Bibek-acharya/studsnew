"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { FACULTIES, LEVELS } from "@/services/catalogFacets";

const SELECT_CLASS =
  "h-11 min-w-0 flex-1 border-0 border-t border-[#E4E7F2] bg-white px-3 text-sm text-[#0B1035] outline-none sm:flex-none sm:border-l sm:border-t-0";

/**
 * The hero search, the one interactive piece of the landing.
 *
 * Keyword, level and faculty all land on the study notes collection, which
 * seeds its search box and filters from `?q=`, `?level=` and `?faculty=`.
 * The other collections are one click away from the cards below.
 */
export default function StudyResourcesHeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [faculty, setFaculty] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (level) params.set("level", level);
    if (faculty) params.set("faculty", faculty);
    const suffix = params.toString();
    router.push(`/study-resources/study-notes${suffix ? `?${suffix}` : ""}`);
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex w-full flex-wrap items-center gap-2 rounded-[14px] border border-[#CDD2E4] bg-white p-2 shadow-[0_10px_30px_rgba(36,51,245,0.08)]"
    >
      <label
        htmlFor="study-resources-hero-query"
        className="flex min-w-0 flex-[1_1_100%] items-center gap-2.5 pl-2.5 text-[#5B6178] sm:flex-[1_1_220px]"
      >
        <Search width={18} height={18} aria-hidden="true" />
        <span className="sr-only">Subject or keyword</span>
        <input
          id="study-resources-hero-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Subject or keyword"
          className="h-11 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#0B1035] outline-none placeholder:text-[#5B6178]"
        />
      </label>
      <select
        aria-label="Level or class"
        value={level}
        onChange={(event) => setLevel(event.target.value)}
        className={SELECT_CLASS}
      >
        <option value="">All levels</option>
        {LEVELS.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select
        aria-label="Faculty"
        value={faculty}
        onChange={(event) => setFaculty(event.target.value)}
        className={SELECT_CLASS}
      >
        <option value="">All faculties</option>
        {FACULTIES.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <button
        type="submit"
        className="h-12 w-full flex-none rounded-[10px] bg-[#2433F5] px-6 sm:w-auto text-[15px] font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
      >
        Search
      </button>
    </form>
  );
}
