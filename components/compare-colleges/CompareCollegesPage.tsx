"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { apiService } from "@/services/api";
import CollegeLogo from "./CollegeLogo";
import CollegeOptions from "./CollegeOptions";
import { loadPopularComparisons, type CollegeOption, type PopularPair } from "./compareData";

const LEVEL_CHOICES = [
  { label: "Any level", value: "" },
  { label: "+2", value: "+2" },
  { label: "Bachelor", value: "Bachelor" },
  { label: "Master", value: "Master" },
];

const resultPath = (a: number, b: number) => `/compare-colleges/result?college1=${a}&college2=${b}`;

function CollegeSlot({
  label, level, picked, otherId, onPick,
}: {
  label: string;
  level: string;
  picked: CollegeOption | null;
  otherId?: number;
  onPick: (college: CollegeOption | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const shown = picked?.name ?? query;

  return (
    <div
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      className={`relative w-full min-w-0 md:flex-1 ${open ? "z-20" : "z-[1]"}`}
    >
      <div className="flex h-16 items-center gap-3.5 rounded-xl bg-white pl-[18px] pr-2 focus-within:ring-4 focus-within:ring-white/40">
        {picked ? (
          <CollegeLogo src={picked.logo} name={picked.name} className="-ml-1.5 h-11 w-11 text-sm" />
        ) : (
          <Search aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[#6b7280]" strokeWidth={1.8} />
        )}
        <input
          type="text"
          autoComplete="off"
          aria-label={label}
          placeholder={label}
          value={shown}
          onChange={(event) => {
            onPick(null);
            setQuery(event.target.value);
            setOpen(true);
          }}
          className={`h-14 min-w-0 flex-1 text-ellipsis bg-transparent text-base text-[#1f2937] outline-none placeholder:text-[#6b7280] ${picked ? "font-semibold" : ""}`}
        />
        {shown && (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={() => {
              onPick(null);
              setQuery("");
            }}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#4b5563] hover:bg-[#f3f4f6]"
          >
            <X aria-hidden="true" className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
      {open && !picked && (
        <CollegeOptions
          query={query}
          level={level}
          skip={otherId ? [otherId] : []}
          onPick={(college) => {
            onPick(college);
            setOpen(false);
          }}
          className="absolute inset-x-0 top-[72px] max-h-80 rounded-xl shadow-[0_20px_48px_rgba(15,23,42,.24)]"
        />
      )}
    </div>
  );
}

export default function CompareCollegesPage({ initialPopular }: { initialPopular?: PopularPair[] }) {
  const router = useRouter();
  const [level, setLevel] = useState("");
  const [first, setFirst] = useState<CollegeOption | null>(null);
  const [second, setSecond] = useState<CollegeOption | null>(null);
  // Only runs when the server could not load them.
  const popular = useQuery({
    queryKey: ["popular-comparisons"],
    queryFn: loadPopularComparisons,
    initialData: initialPopular,
    enabled: !initialPopular,
  });

  const compare = () => {
    if (!first || !second) return;
    apiService
      .logComparison({
        college1_id: first.id,
        college2_id: second.id,
        college1_name: first.name,
        college2_name: second.name,
      })
      .catch((error) => console.error("Failed to log comparison:", error));
    router.push(resultPath(first.id, second.id));
  };

  return (
    <div className="w-full bg-white px-3 pt-4 text-[#171717] md:pt-7 xs:px-4 sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-350 flex-col items-center rounded-xl bg-brand-blue px-4 py-10 text-center md:px-6 md:pb-[60px] md:pt-14">
        <h1 className="text-[31px] font-bold leading-[1.2] tracking-[-0.03em] text-white md:text-[54px]">
          Compare colleges to
          <br />
          find the best fit
        </h1>
        <p className="mt-3.5 max-w-[600px] text-balance text-lg font-medium leading-7 text-white">
          Fees, programs, facilities and reviews of Nepali colleges, side by side.
        </p>
        <div role="group" aria-label="What are you joining?" className="mt-8 flex flex-wrap justify-center gap-2">
          {LEVEL_CHOICES.map((choice) => (
            <button
              key={choice.label}
              type="button"
              aria-pressed={level === choice.value}
              onClick={() => setLevel(choice.value)}
              className={`h-11 rounded-full border px-5 text-[15px] font-semibold ${
                level === choice.value
                  ? "border-white bg-white text-brand-blue"
                  : "border-[#8f95ff] bg-brand-blue text-white hover:border-white"
              }`}
            >
              {choice.label}
            </button>
          ))}
        </div>
        <div className="mt-6 flex w-full max-w-[980px] flex-col items-center gap-3 md:flex-row md:gap-5">
          <CollegeSlot label="First college" level={level} picked={first} otherId={second?.id} onPick={setFirst} />
          <span className="shrink-0 text-xl font-bold text-white">vs</span>
          <CollegeSlot label="Second college" level={level} picked={second} otherId={first?.id} onPick={setSecond} />
        </div>
        <button
          type="button"
          onClick={compare}
          disabled={!first || !second}
          className="mt-6 h-14 w-[220px] rounded-xl bg-white text-base font-bold text-brand-blue hover:bg-[#eef0ff] disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white"
        >
          Compare Now
        </button>
      </section>

      {(popular.isLoading || popular.isError || !!popular.data?.length) && (
        <section className="mx-auto w-full max-w-350 pb-[72px] pt-16">
          <h2 className="text-[30px] font-bold leading-[38px] tracking-[-0.025em] text-[#111827]">Popular comparisons</h2>
          {popular.isError && (
            <p role="alert" className="mt-4 text-[15px] text-red-700">Could not load popular comparisons.</p>
          )}
          <div className="mt-7 grid auto-rows-fr grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {popular.isLoading &&
              [1, 2, 3].map((n) => (
                <div key={n} className="h-[230px] rounded-xl bg-[#eef0f5] motion-safe:animate-pulse" />
              ))}
            {popular.data?.map(({ pair: [a, b], common }) => (
              <Link
                key={`${a.id}-${b.id}`}
                href={resultPath(a.id, b.id)}
                aria-label={`Compare ${a.name} with ${b.name}`}
                className="flex flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white text-center hover:border-brand-blue hover:shadow-[0_8px_24px_rgba(15,23,42,.07)]"
              >
                <span className="relative grid w-full flex-1 grid-cols-2 px-3 pb-5 pt-7">
                  <span aria-hidden="true" className="absolute left-1/2 top-[52px] -ml-4 grid h-8 w-8 place-items-center rounded-full bg-[#111827] text-[11px] font-bold text-white">
                    VS
                  </span>
                  {[a, b].map((college) => (
                    <span key={college.id} className="flex min-w-0 flex-col items-center gap-3.5 px-2">
                      <span className="grid h-20 w-full place-items-center">
                        <CollegeLogo
                          src={college.logo}
                          name={college.name}
                          className="h-20 w-full max-w-[132px]"
                          initialsClassName="h-[72px] w-[72px] rounded-full text-xl"
                        />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-balance text-[15px] font-bold leading-[21px] text-[#111827]">{college.name}</span>
                        <span className="text-[13px] text-[#5b6472]">{college.location}</span>
                      </span>
                    </span>
                  ))}
                </span>
                <span className="w-full border-t border-[#e5e7eb] bg-[#f9fafb] px-5 py-[13px] text-sm font-medium text-[#4b5563]">
                  {common}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
