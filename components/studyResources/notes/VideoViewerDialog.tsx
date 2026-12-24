"use client";

/**
 * The video viewer: opened from a video card. The real player (and its
 * playback-token request) mounts only once the lecture is playable: either the
 * coin gate is off / the student already holds it, or they just unlocked it
 * here. Otherwise the stage shows the same coin-aware action the cards use.
 */
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React, { useEffect, useState } from "react";
import { Bookmark, Lock, Star, X } from "lucide-react";
import ResourceAccessDialog from "@/components/coins/ResourceAccessDialog";
import type { ResolvedResourceAccess } from "@/components/coins/useCoinState";
import type { StudyResource } from "@/services/studyResourcesApi";
import { facultyVisual, initialsOf } from "../cardVisuals";
import { UNGATED_ACCESS } from "../ResourceCard";
import VideoLecturePlayer from "../VideoLecturePlayer";
import { formatCount, formatDuration } from "../videoFormat";

export default function VideoViewerDialog({
  lecture,
  upNext,
  access,
  busy,
  bookmarked,
  onToggleBookmark,
  onSignIn,
  onOpenReviews,
  onSelect,
  onClose,
}: {
  lecture: StudyResource;
  /** Other lectures from the same list, offered under "Up next". */
  upNext: StudyResource[];
  access: ResolvedResourceAccess | null;
  busy?: boolean;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  onSignIn: () => void;
  onOpenReviews: () => void;
  onSelect: (next: StudyResource) => void;
  onClose: () => void;
}) {
  const visual = facultyVisual(lecture.faculty);
  const [unlockedId, setUnlockedId] = useState<number | null>(null);
  const playable =
    access === null || access.state === "unlocked" || unlockedId === lecture.id;
  const teacher = lecture.uploader || "StudSphere";
  const meta = [
    lecture.level,
    lecture.faculty,
    lecture.duration_seconds ? formatDuration(lecture.duration_seconds) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-[#0B1035]/60 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-viewer-title"
        className="flex max-h-[calc(100vh-48px)] w-full max-w-[1180px] flex-col overflow-hidden rounded-[18px] bg-white shadow-[0_30px_80px_rgba(11,16,53,0.35)]"
      >
        <div className="flex items-center gap-3 border-b border-[#E4E7F2] py-3 pl-5 pr-3">
          <span className="flex-1 text-[13px] font-semibold text-[#5B6178]">
            Video lecture
          </span>
          <button
            type="button"
            aria-label="Close video"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#0B1035] hover:bg-[#EEF0F8]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-wrap gap-6 overflow-y-auto px-6 pb-7 pt-5">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
            {playable ? (
              <VideoLecturePlayer key={lecture.id} lecture={lecture} />
            ) : (
              <div
                className="flex aspect-video w-full flex-col items-center justify-center gap-4 rounded-xl bg-[#0B1035] p-6 text-center text-white"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
                  <Lock size={24} aria-hidden="true" />
                </span>
                <p className="m-0 max-w-sm text-sm leading-normal text-white/80">
                  Unlock this lecture to watch it in full.
                </p>
                <ResourceAccessDialog
                  access={access ?? UNGATED_ACCESS}
                  resource={lecture}
                  resourceType="video"
                  signInHref="/login"
                  enabled={access !== null}
                  busy={busy}
                  onSignIn={onSignIn}
                  onUnlocked={() => setUnlockedId(lecture.id)}
                  onPlainAction={() => setUnlockedId(lecture.id)}
                />
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span
                  className="text-xs font-bold uppercase tracking-[0.06em]"
                  style={{ color: visual.fg }}
                >
                  {lecture.subject || "Lecture"}
                </span>
                <h2
                  id="video-viewer-title"
                  className="m-0 text-[22px] font-bold leading-[1.28] text-[#0B1035]"
                >
                  {lecture.title}
                </h2>
                <span className="text-[13px] text-[#5B6178]">
                  {meta}
                  {lecture.views !== undefined
                    ? ` · ${formatCount(lecture.views)} views`
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenReviews}
                  className="flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#0B1035] hover:bg-[#EEF0F8]"
                >
                  <Star size={17} aria-hidden="true" />
                  {lecture.rating ? lecture.rating.toFixed(1) : "Rate"}
                  {lecture.reviews ? ` (${lecture.reviews})` : ""}
                </button>
                <button
                  type="button"
                  aria-pressed={bookmarked}
                  onClick={onToggleBookmark}
                  className="flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold hover:bg-[#EEF0F8]"
                  style={{ color: bookmarked ? "#2433F5" : "#0B1035" }}
                >
                  <Bookmark
                    size={17}
                    fill={bookmarked ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  {bookmarked ? "Saved" : "Save"}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6E8F5] text-xs font-bold text-[#0B1035]">
                {initialsOf(teacher)}
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#0B1035]">{teacher}</span>
                <span className="text-xs text-[#5B6178]">Teacher</span>
              </div>
            </div>
          </div>

          {upNext.length > 0 && (
            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5">
              <span className="text-xs font-bold tracking-[0.06em] text-[#5B6178]">
                UP NEXT
              </span>
              {upNext.map((next) => (
                <button
                  key={next.id}
                  type="button"
                  onClick={() => onSelect(next)}
                  className="flex items-start gap-3 rounded-xl border-0 bg-transparent p-2 text-left hover:bg-[#EEF0F8]"
                >
                  <span
                    className="flex aspect-video w-[120px] shrink-0 items-end justify-end rounded-lg p-1.5"
                    style={{ background: facultyVisual(next.faculty).fg }}
                  >
                    <span className="rounded bg-[#0B1035]/85 px-1.5 text-[11px] font-semibold text-white">
                      {formatDuration(next.duration_seconds)}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug text-[#0B1035]">
                      {next.title}
                    </span>
                    <span className="text-xs text-[#5B6178]">
                      {next.uploader || "StudSphere"}<VerifiedBadge userId={next.uploaded_by} />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
