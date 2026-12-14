"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/services/AuthContext";
import type { StudyResource } from "@/services/studyResourcesApi";
import ResourcePreviewButton from "./ResourcePreviewButton";
import ReviewDialog from "./reviews/ReviewDialog";
import { StarRow } from "./reviews/Stars";
import { initialsOf } from "./cardVisuals";
import { formatResourceDate, resourceFileType } from "./studyResourcesLandingFormat";
import { formatFileSize } from "./videoFormat";

const CARD_SHELL =
  "rounded-2xl border border-[#E4E7F2] bg-white transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]";
const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";

/**
 * The landing's "Popular Subject Notes" cards. A client island because the
 * rating button opens the same ratings dialog the collection pages use, and
 * the new average has to show on the card straight away.
 */
export default function PopularNoteCards({ notes }: { notes: StudyResource[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState(notes);
  const [target, setTarget] = useState<StudyResource | null>(null);

  return (
    <>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
        {items.map((note) => {
          const uploader = note.uploader || "StudSphere";
          const count = note.reviews ?? 0;
          const rated = count > 0 && (note.rating ?? 0) > 0;
          return (
            <article key={note.id} className={`flex flex-col gap-3.5 p-[18px] ${CARD_SHELL}`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#ECEEFF] text-[#2433F5]">
                  <FileText width={20} height={20} aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#ECEEFF] px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.04em] text-[#2433F5]">
                    {note.level || note.course || "General"}
                  </span>
                  {note.board && (
                    <span className="rounded-full bg-[#F1F2F8] px-2.5 py-0.5 text-xs font-semibold text-[#2E3450]">
                      {note.board}
                    </span>
                  )}
                </div>
              </div>
              <h3 className="m-0 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
                {note.title}
              </h3>
              <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
                <span>{formatResourceDate(note.created_at)}</span>
                <span>
                  {resourceFileType(note)} · {formatFileSize(note.file_size)}
                </span>
              </div>
              <div className="h-px bg-[#E4E7F2]" />
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6E8F5] text-xs font-bold text-[#0B1035]">
                  {initialsOf(uploader)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[11px] text-[#5B6178]">Uploaded by</span>
                  <span className="truncate text-[13px] font-semibold text-[#0B1035]">
                    {uploader}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTarget(note)}
                  aria-label={
                    rated
                      ? `Rated ${note.rating?.toFixed(1)} out of 5 from ${count} ratings. Open ratings and reviews`
                      : "Rate this resource"
                  }
                  className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border-0 bg-transparent px-1.5 py-1 text-[13px] text-[#5B6178] hover:bg-[#F6F7FB] focus-visible:outline-2 focus-visible:outline-[#2433F5]"
                >
                  {rated && (
                    <span className="inline-flex items-center gap-1">
                      <StarRow value={1} size={13} className="[&>span:not(:first-child)]:hidden" />
                      <strong className="text-[#0B1035]">{note.rating?.toFixed(1)}</strong>({count})
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#2433F5] underline">Rate this</span>
                </button>
              </div>
              <div className="flex gap-2">
                <ResourcePreviewButton
                  resource={note}
                  className={`${PRIMARY_BUTTON} h-11 flex-1 text-sm`}
                />
                <Link
                  href="/study-resources/study-notes"
                  aria-label="Browse all study notes"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#CDD2E4] text-[#0B1035] transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
                >
                  <ArrowRight width={18} height={18} aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {target && (
        <ReviewDialog
          open
          onClose={() => setTarget(null)}
          target="study-resources"
          id={target.id}
          title={target.title}
          noun="resource"
          signedIn={Boolean(user)}
          onSignIn={() => {
            setTarget(null);
            router.push("/login");
          }}
          onChanged={(summary) =>
            setItems((prev) =>
              prev.map((r) =>
                r.id === target.id
                  ? { ...r, rating: summary.average, reviews: summary.count }
                  : r,
              ),
            )
          }
        />
      )}
    </>
  );
}
