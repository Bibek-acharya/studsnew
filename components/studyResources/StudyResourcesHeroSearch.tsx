"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { STUDY_RESOURCE_CATEGORIES } from "./studyResourceCategories";

/**
 * The hero search, the one interactive piece of the landing.
 *
 * It is a client island because the destination depends on the chosen
 * collection, and the site has no combined public catalogue to send everyone
 * to: "All resources" goes to the global search page (the same destination the
 * navbar search uses), a chosen collection goes to its own route. The query is
 * carried as `?q=`, which the collection pages seed their search state from.
 */
export default function StudyResourcesHeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    const suffix = trimmed ? `?q=${encodeURIComponent(trimmed)}` : "";
    router.push(
      collection
        ? `/study-resources/${collection}${suffix}`
        : `/search${suffix}`,
    );
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex w-full flex-wrap items-center gap-2 rounded-[14px] border border-[#CDD2E4] bg-white p-2 shadow-[0_10px_30px_rgba(36,51,245,0.08)]"
    >
      <label
        htmlFor="study-resources-hero-query"
        className="flex min-w-0 flex-[1_1_100%] sm:flex-[1_1_220px] items-center gap-2.5 pl-2.5 text-[#5B6178]"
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
        aria-label="Collection"
        value={collection}
        onChange={(event) => setCollection(event.target.value)}
        className="h-11 min-w-0 flex-1 border-0 border-t border-[#E4E7F2] bg-white px-3 sm:flex-none sm:border-l sm:border-t-0 text-sm text-[#0B1035] outline-none"
      >
        <option value="">All resources</option>
        {STUDY_RESOURCE_CATEGORIES.map((category) => (
          <option key={category.slug} value={category.slug}>
            {category.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="h-12 flex-none rounded-[10px] bg-[#2433F5] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
      >
        Search
      </button>
    </form>
  );
}
