"use client";

import CollegeLogo from "./CollegeLogo";
import type { CollegeOption } from "./compareData";
import { useCollegeSearch } from "./useCollegeSearch";

/** The list under a college search box. Mount it only while it is open. */
export default function CollegeOptions({
  query, level = "", skip, onPick, className,
}: {
  query: string;
  level?: string;
  /** Colleges already in the comparison. */
  skip: number[];
  onPick: (college: CollegeOption) => void;
  className: string;
}) {
  const { options, searching, failed } = useCollegeSearch(query, level, true);
  const shown = options.filter((college) => !skip.includes(college.id));

  return (
    <div className={`overflow-y-auto bg-white text-left ${className}`}>
      {searching ? (
        <p role="status" className="p-5 text-[15px] text-[#4b5563]">Searching colleges...</p>
      ) : failed ? (
        <p role="alert" className="p-5 text-[15px] text-red-700">Could not search colleges. Please try again.</p>
      ) : shown.length === 0 ? (
        <div role="status" className="p-5">
          <p className="text-[15px] font-semibold text-[#1f2937]">
            {query.trim() ? <>No college matches “{query.trim()}”</> : "No colleges to show"}
          </p>
          <p className="mt-1 text-sm text-[#5b6472]">Check the spelling, or search by district such as Lalitpur.</p>
        </div>
      ) : (
        <ul>
          {shown.map((college) => (
            <li key={`${college.id}-${college.institutionId ?? ""}`} className="border-b border-[#f0f2f6] last:border-b-0">
              <button
                type="button"
                onClick={() => onPick(college)}
                className="flex min-h-[72px] w-full items-center gap-3.5 px-[18px] py-3 text-left hover:bg-[#f6f7f8]"
              >
                <CollegeLogo src={college.logo} name={college.name} className="h-[46px] w-[46px] text-sm" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-semibold text-[#1f2937]">{college.name}</span>
                  <span className="text-[13px] text-[#5b6472]">{college.location}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
