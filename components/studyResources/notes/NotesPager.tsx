"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const BTN =
  "flex h-11 items-center justify-center rounded-[10px] border text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";

/** First, last and a window around the current page, 44px targets. */
export default function NotesPager({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  const pages: Array<number | "gap"> = [1];
  if (start > 2) pages.push("gap");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push("gap");
  pages.push(totalPages);

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center gap-2.5 pt-4">
      <div className="flex flex-wrap justify-center gap-1.5">
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={`${BTN} w-11 border-[#E4E7F2] bg-white text-[#0B1035] hover:bg-[#EEF0F8] disabled:opacity-40`}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        {pages.map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className={`${BTN} min-w-11 border-transparent px-3 text-[#5B6178]`}>
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-label={`Page ${p}`}
              aria-current={p === currentPage ? "page" : undefined}
              onClick={() => onPageChange(p)}
              className={`${BTN} min-w-11 px-3 ${
                p === currentPage
                  ? "border-[#2433F5] bg-[#2433F5] text-white"
                  : "border-[#E4E7F2] bg-white text-[#0B1035] hover:bg-[#EEF0F8]"
              }`}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={`${BTN} w-11 border-[#E4E7F2] bg-white text-[#0B1035] hover:bg-[#EEF0F8] disabled:opacity-40`}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
