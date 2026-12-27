"use client";

/**
 * The one study-resource card.
 *
 * This file exists because the card was written out twice in full —
 * `StudyResourcesPage.tsx:400-484` and `VideoLecturesPage.tsx:262-320` — with
 * the two copies free to drift. That drift is not hypothetical: the video copy
 * had already gained a `text-slate-400` "Sign in to play" label at 2.56:1
 * contrast (06 §11.2) that the document copy did not have, and a gate written
 * twice is a gate that will charge someone on one page and not another. The
 * coin state is now written once, here.
 *
 * **This is a refactor plus an addition, not a redesign.** Every class below is
 * one the two copies already had, kept deliberately unchanged: the
 * `rounded-md` / `border-gray-200` tile of the document card, and the
 * `rose`-ringed selectable button of the video card. The dialect question was
 * settled in 06 §0.3 and is not reopened here — the gray / brand-blue language
 * wins structurally, and the `rose` and `slate-950` of the video surfaces are a
 * documented exception that stays exactly as it is.
 *
 * The two shapes are genuinely different — one is an `<article>` with an action
 * button in its footer, the other a `<button>` that selects a lecture — so they
 * are two wrappers around ONE body. The wrapper is the only part that differs.
 * Title, description, metadata, count, coin badge and primary action are written
 * once and cannot disagree between the two catalogues.
 */
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React from "react";
import Link from "next/link";
import UploaderAvatar from "./UploaderAvatar";
import { resourcePath } from "./resourceSeo";
import {
  Bookmark,
  Calendar,
  Clock,
  Download,
  Eye,
  FileText,
  PlayCircle,
} from "lucide-react";
import CoinBadge from "@/components/coins/CoinBadge";
import ResourceAccessDialog from "@/components/coins/ResourceAccessDialog";
import ResourcePreviewButton from "./ResourcePreviewButton";
import type { ResolvedResourceAccess } from "@/components/coins/useCoinState";
import {
  isVideoStudyResourceType,
  type StudyResource,
} from "@/services/studyResourcesApi";
import { formatCount, formatDuration } from "./videoFormat";
import { StarRow } from "./reviews/Stars";
import {
  DIFFICULTY_COLOURS,
  facultyVisual,
  shortDate,
} from "./cardVisuals";

export type ResourceCardVariant = "document" | "video";

export interface ResourceCardProps {
  resource: StudyResource;
  variant: ResourceCardVariant;
  /**
   * Resolved coin state, or null when the gate is off for this item. Null draws
   * no badge and mounts no dialog, so the card is byte-for-byte the card that
   * shipped before coins existed.
   */
  access: ResolvedResourceAccess | null;
  /** Video variant only: this lecture is loaded in the player. */
  selected?: boolean;
  /** Video variant only: pick this lecture. */
  onSelect?: () => void;
  /** The real action once access is settled: today's download or watch. */
  onPrimaryAction: () => void;
  onSignIn: () => void;
  /** This card's own unlock request is in flight. */
  busy?: boolean;
  /** Opens the ratings and reviews dialog; omit and the rating is plain text. */
  onOpenReviews?: () => void;
  /** Document variant: bookmark state and toggle; omit to hide the button. */
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  /** Notes only: opens the in-page viewer. Present, it swaps in the notes card. */
  onOpen?: () => void;
}

function typeLabel(value: string): string {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** 0 → "—", 12_345_678 → "11.8 MB". The document card's own helper, unchanged. */
function formatFileSize(bytes: number | string): string {
  const size = Number(bytes) || 0;
  if (size <= 0) return "—";
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(size / 1024)} KB`;
}

type Kind = "notes" | "past" | "model" | "syllabus" | "video" | "other";

function kindOf(type: string | undefined): Kind {
  const t = (type ?? "").toLowerCase().replace(/[^a-z]+/g, "-");
  if (t.includes("video")) return "video";
  if (t.includes("past")) return "past";
  if (t.includes("model")) return "model";
  if (t.includes("syllabus")) return "syllabus";
  if (t.includes("note")) return "notes";
  return "other";
}

const PRIMARY_LABEL: Record<Kind, string> = {
  notes: "Read",
  past: "Read paper",
  model: "View set",
  syllabus: "View syllabus",
  video: "Watch now",
  other: "Read",
};

function MetaItem({
  icon: Icon,
  children,
}: {
  icon: typeof Calendar;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={14} aria-hidden="true" />
      {children}
    </span>
  );
}

/**
 * The canvas card, shared by every collection. Faculty sets the colour; the
 * collection decides the cover badges, the meta line and the primary label.
 * The coin badge sits on the subject row and the access dialog is the download
 * action, so the coin state is still written once.
 */
function CardBody({
  resource,
  variant,
  access,
  onPrimaryAction,
  onSignIn,
  busy,
  onOpenReviews,
  bookmarked,
  onToggleBookmark,
}: {
  resource: StudyResource;
  variant: ResourceCardVariant;
  access: ResolvedResourceAccess | null;
  onPrimaryAction: () => void;
  onSignIn: () => void;
  busy?: boolean;
  onOpenReviews?: () => void;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
}) {
  const detailHref = resourcePath(resource);
  const isVideo = isVideoStudyResourceType(resource.resource_type);
  const kind = isVideo ? "video" : kindOf(resource.resource_type);
  const visual = facultyVisual(resource.faculty);
  const Icon = isVideo ? PlayCircle : visual.icon;
  const subject =
    resource.subject ||
    resource.course ||
    typeLabel(resource.resource_type || "");
  const sub2 =
    [resource.level, resource.faculty].filter(Boolean).join(" · ") ||
    [resource.course !== subject ? resource.course : "", resource.year]
      .filter(Boolean)
      .join(" · ");
  const date = shortDate(resource.created_at);
  const fileType = (resource.file_name?.split(".").pop() ?? "").toUpperCase();
  const sizeOrPages = resource.pages
    ? `${resource.pages} pages`
    : formatFileSize(resource.file_size);

  let badge = resource.board ?? "";
  let badge2 = resource.language ?? "";
  if (kind === "past") {
    badge = [resource.year, resource.exam_type].filter(Boolean).join(" · ");
    badge2 = resource.board ?? "";
  }

  const meta: React.ReactNode[] = [];
  if (kind === "model") {
    if (resource.exam_minutes)
      meta.push(
        <MetaItem key="m" icon={Clock}>
          {resource.exam_minutes} min
        </MetaItem>,
      );
    meta.push(
      <MetaItem key="s" icon={FileText}>
        {sizeOrPages}
      </MetaItem>,
    );
  } else if (kind === "syllabus") {
    meta.push(
      <MetaItem key="o" icon={Calendar}>
        {["Official", resource.board, date && `updated ${date}`]
          .filter(Boolean)
          .join(" · ")}
      </MetaItem>,
    );
  } else if (kind === "video") {
    meta.push(
      <MetaItem key="v" icon={Eye}>
        <span className="sr-only">Views:</span>
        {formatCount(resource.views ?? 0)} views{date ? ` · ${date}` : ""}
      </MetaItem>,
    );
  } else {
    meta.push(
      <MetaItem key="d" icon={Calendar}>
        {kind === "past" ? `Uploaded ${date}` : date || resource.year}
      </MetaItem>,
    );
    meta.push(
      <MetaItem key="s" icon={FileText}>
        {[sizeOrPages, kind === "past" ? resource.language : fileType]
          .filter(Boolean)
          .join(" · ")}
      </MetaItem>,
    );
  }
  if (!isVideo) {
    meta.push(
      <MetaItem key="dl" icon={Download}>
        {resource.downloads} downloads
      </MetaItem>,
    );
  }
  if (resource.year && kind !== "past" && !sub2.includes(resource.year)) {
    meta.push(
      <MetaItem key="y" icon={Calendar}>
        {resource.year}
      </MetaItem>,
    );
  }

  const difficulty =
    kind === "model" && resource.difficulty
      ? DIFFICULTY_COLOURS[resource.difficulty]
      : null;
  const uploader = resource.uploader || "StudSphere";
  const count = resource.reviews ?? 0;
  const rated = count > 0 && (resource.rating ?? 0) > 0;

  return (
    <>
      {kind !== "syllabus" && (
        <div
          className="relative flex aspect-video w-full items-center justify-center rounded-[10px]"
          style={{ background: visual.bg, color: visual.fg }}
        >
          <Icon size={46} strokeWidth={1.5} aria-hidden="true" />
          {badge && (
            <span
              className="absolute left-2.5 top-2.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold"
              style={{ color: visual.fg }}
            >
              {badge}
            </span>
          )}
          {badge2 && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-semibold text-[#2E3450]">
              {badge2}
            </span>
          )}
          {isVideo && (
            <span className="absolute bottom-2.5 right-2.5 rounded-md bg-[#0B1035]/80 px-2 py-0.5 text-xs font-semibold text-white">
              {formatDuration(resource.duration_seconds)}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: visual.bg, color: visual.fg }}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-xs font-bold uppercase tracking-[0.06em]"
            style={{ color: visual.fg }}
          >
            {subject}
          </span>
          {sub2 && (
            <span className="truncate text-xs text-[#5B6178]">{sub2}</span>
          )}
        </div>
        {access && <CoinBadge access={access} />}
        {onToggleBookmark && (
          <button
            type="button"
            onClick={onToggleBookmark}
            aria-pressed={Boolean(bookmarked)}
            aria-label={bookmarked ? "Remove bookmark" : "Save to bookmarks"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent text-[#5B6178] hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-[#2433F5]"
          >
            <Bookmark
              size={18}
              aria-hidden="true"
              className={bookmarked ? "text-[#2433F5]" : undefined}
              fill={bookmarked ? "currentColor" : "none"}
            />
          </button>
        )}
        {difficulty && (
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ background: difficulty.bg, color: difficulty.fg }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: difficulty.fg }}
            />
            {resource.difficulty}
          </span>
        )}
      </div>

      <h3 className="m-0 line-clamp-2 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
        {detailHref ? (
          <Link
            href={detailHref}
            className="hover:underline focus-visible:underline"
          >
            {resource.title}
          </Link>
        ) : (
          resource.title
        )}
      </h3>

      {kind === "syllabus" && (
        <dl className="m-0 grid grid-cols-2 gap-2 rounded-[10px] bg-[#F6F7FB] px-3.5 py-3">
          <div className="flex flex-col">
            <dd className="order-1 m-0 text-lg font-bold text-[#0B1035]">
              {resource.pages || "—"}
            </dd>
            <dt className="order-2 text-xs text-[#5B6178]">Pages</dt>
          </div>
          <div className="flex flex-col">
            <dd className="order-1 m-0 text-lg font-bold text-[#0B1035]">
              {resource.academic_year || "—"}
            </dd>
            <dt className="order-2 text-xs text-[#5B6178]">Academic year</dt>
          </div>
        </dl>
      )}

      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
        {meta}
      </div>

      {kind !== "syllabus" && (
        <>
          <div className="h-px bg-[#E4E7F2]" />
          <div className="flex items-center gap-2.5">
            <UploaderAvatar uploader={resource.uploader} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-[11px] text-[#5B6178]">
                {isVideo ? "Teacher" : "Uploaded by"}
              </span>
              <span className="truncate text-[13px] font-semibold text-[#0B1035]">
                {uploader}
                <VerifiedBadge userId={resource.uploaded_by} />
              </span>
            </div>
            {onOpenReviews ? (
              <button
                type="button"
                onClick={onOpenReviews}
                aria-label={
                  rated
                    ? `Rated ${resource.rating?.toFixed(1)} out of 5 from ${count} ratings. Open ratings and reviews`
                    : "Rate this resource"
                }
                className="flex shrink-0 flex-col items-end gap-0.5 rounded-lg border-0 bg-transparent px-1.5 py-1 text-[13px] text-[#5B6178] hover:bg-[#F6F7FB] focus-visible:outline-2 focus-visible:outline-[#2433F5]"
              >
                {rated && (
                  <span className="inline-flex items-center gap-1">
                    <StarRow
                      value={1}
                      size={13}
                      className="[&>span:not(:first-child)]:hidden"
                    />
                    <strong className="text-[#0B1035]">
                      {resource.rating?.toFixed(1)}
                    </strong>
                    ({count})
                  </span>
                )}
                <span className="text-xs font-semibold text-[#2433F5] underline">
                  Rate this
                </span>
              </button>
            ) : (
              rated && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[13px] text-[#5B6178]">
                  <strong className="text-[#0B1035]">
                    ★ {resource.rating?.toFixed(1)}
                  </strong>
                  ({count})
                </span>
              )
            )}
          </div>
        </>
      )}

      {/*
        The video tile is itself the selection button, so it carries no
        actions of its own: the player is where playback is authorized.
      */}
      {variant === "document" && (
        <div className="mt-auto flex items-center gap-2 [&>*]:min-w-0">
          <ResourcePreviewButton
            resource={resource}
            label={PRIMARY_LABEL[kind]}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] border-0 bg-[#2433F5] px-4 text-sm font-semibold text-white hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
          />
          <ResourceAccessDialog
            access={access ?? UNGATED_ACCESS}
            resource={resource}
            resourceType={isVideo ? "video" : "study_resource"}
            signInHref="/login"
            enabled={access !== null}
            busy={busy}
            onSignIn={onSignIn}
            onUnlocked={onPrimaryAction}
            onPlainAction={onPrimaryAction}
          />
        </div>
      )}
    </>
  );
}

/** A stroked icon drawn from the design board's own path data. */
function LineIcon({
  d,
  size,
  fill = "none",
  className,
}: {
  d: string;
  size: number;
  fill?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

/** 1,200 → "1.2K", as the video board writes view counts. */
const compactCount = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** The cover icon of each collection's design board. */
const COVER_ICONS: Partial<Record<Kind, string>> & { notes: string } = {
  notes: "M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zM8 7h7M8 11h7M8 15h4",
  past: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h3M12 9.5h.01",
  model:
    "M4 6h3v3H4zM4 15h3v3H4zM10 7.5h10M10 16.5h10M4.5 10.5l1.2 1.2L8.5 9",
  syllabus:
    "M9 3h6v3H9zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 11h6M9 15h4",
};

/**
 * The collection pages' card (notes, past papers, model questions, syllabus and
 * video lectures), measured off the design boards: the whole tile opens the
 * viewer, the rating pill opens the reviews, and the primary action (unlock /
 * download) lives in the viewer. `leading-[normal]` because the boards set none.
 */
function NotesResourceCard({
  resource,
  onOpen,
  onOpenReviews,
  bookmarked,
  onToggleBookmark,
}: ResourceCardProps & { onOpen: () => void }) {
  const visual = facultyVisual(resource.faculty);
  const uploader = resource.uploader || "StudSphere";
  const count = resource.reviews ?? 0;
  const rated = count > 0 && (resource.rating ?? 0) > 0;
  const date = shortDate(resource.created_at) || resource.year;
  const fileType = (resource.file_name?.split(".").pop() ?? "").toUpperCase();
  const size = resource.pages
    ? `${resource.pages} pages`
    : formatFileSize(resource.file_size);
  const kind = kindOf(resource.resource_type);
  const isPast = kind === "past";
  const isVideo = isVideoStudyResourceType(resource.resource_type);
  // The model-question and syllabus boards end the card at its title.
  const hasFooter = isVideo || (kind !== "model" && kind !== "syllabus");
  const level = resource.level || resource.subject || "Notes";
  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-[14px] border border-[#E4E7F2] bg-white p-[18px] leading-[normal] transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]">
      <div
        className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[10px] text-white"
        style={{
          background:
            "linear-gradient(135deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 55%),#0000FF",
        }}
      >
        {isVideo ? (
          <span className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-white text-[#0000FF] shadow-[0_8px_20px_rgba(11,16,53,0.25)]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </span>
        ) : (
          <LineIcon d={COVER_ICONS[kind] ?? COVER_ICONS.notes} size={46} className="opacity-[.92]" />
        )}
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${isVideo ? "Play" : "Open"} ${resource.title}`}
          className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-0"
        />
        {isVideo && (
          <span className="absolute bottom-2.5 right-2.5 rounded-md bg-[#0B1035]/85 px-2 py-0.5 text-[12px] font-semibold tabular-nums text-white">
            {formatDuration(resource.duration_seconds)}
          </span>
        )}
        {onOpenReviews && (
          <button
            type="button"
            onClick={onOpenReviews}
            aria-label="Ratings and reviews"
            className="absolute left-2.5 top-2.5 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-white/[.94] px-[11px] text-[12px] font-semibold shadow-[0_2px_6px_rgba(11,16,53,0.12)] hover:bg-[#EEF0F8]"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={rated ? "#16A34A" : "#B6BBCC"}
              aria-hidden="true"
            >
              <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
            </svg>
            <span className={rated ? "text-[#0B1035]" : "text-[#8A90A6]"}>
              {rated
                ? `${Math.round(((resource.rating ?? 0) / 5) * 100)}%`
                : "None"}
            </span>
            {rated && (
              <span className="font-medium text-[#8A90A6]">({count})</span>
            )}
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-[12px] font-bold uppercase tracking-[0.06em]"
            style={{ color: visual.fg }}
          >
            {level}
          </span>
          <span className="text-[12px] text-[#5B6178]">{resource.faculty}</span>
        </div>
        {onToggleBookmark && (
          <button
            type="button"
            onClick={onToggleBookmark}
            aria-pressed={Boolean(bookmarked)}
            aria-label="Save"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent hover:bg-[#EEF0F8]"
            style={{ color: bookmarked ? "#2433F5" : "#5B6178" }}
          >
            <LineIcon
              d="M6 3h12v18l-6-4-6 4z"
              size={18}
              fill={bookmarked ? "currentColor" : "none"}
            />
          </button>
        )}
      </div>

      <h3 className="m-0">
        {/* A real link for crawlers and new tabs; a plain click still previews. */}
        <a
          href={resourcePath(resource) ?? undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            onOpen?.();
          }}
          className="flex min-h-[43px] w-full cursor-pointer items-center text-left text-[16px] font-semibold leading-[1.35] text-[#0B1035]"
        >
          <span className="line-clamp-2">{resource.title}</span>
        </a>
      </h3>

      {isVideo && (
        <span className="text-[13px] text-[#5B6178]">
          {compactCount.format(resource.views ?? 0)} views{date ? ` · ${date}` : ""}
        </span>
      )}
      {hasFooter && !isVideo && (
        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
          {date && (
            <span className="inline-flex items-center gap-1.5">
              <LineIcon d="M3 5h18v16H3zM3 10h18M8 3v4M16 3v4" size={14} />
              {isPast ? `Uploaded ${date}` : date}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <LineIcon
              d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5"
              size={14}
            />
            {[size, isPast ? resource.language : fileType]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
      )}

      {hasFooter && (
        <>
          <div className="h-px bg-[#E4E7F2]" />
          <div className="flex items-center gap-2.5">
            <UploaderAvatar uploader={resource.uploader} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-[11px] text-[#5B6178]">
                {isVideo ? "Teacher" : "Uploaded by"}
              </span>
              <span className="truncate text-[13px] font-semibold text-[#0B1035]">
                {uploader}
                <VerifiedBadge userId={resource.uploaded_by} />
              </span>
            </div>
          </div>
        </>
      )}
    </article>
  );
}

/** The document catalogue tile: an `<article>` with its actions in the footer. */
function DocumentResourceCard(props: ResourceCardProps) {
  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-[14px] border border-[#E4E7F2] bg-white p-[18px] transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]">
      <CardBody
        resource={props.resource}
        variant="document"
        access={props.access}
        onPrimaryAction={props.onPrimaryAction}
        onSignIn={props.onSignIn}
        busy={props.busy}
        onOpenReviews={props.onOpenReviews}
        bookmarked={props.bookmarked}
        onToggleBookmark={props.onToggleBookmark}
      />
    </article>
  );
}

/**
 * The video list tile: still the selectable `<button>` with the `rose` ring it
 * always was, still inside the `<li>` the list expects. Nested buttons are
 * invalid HTML, and the selection affordance is the whole point of this tile,
 * so the variant changes the wrapper and nothing else.
 */
function VideoResourceCard({
  resource,
  selected = false,
  onSelect,
  onPrimaryAction,
  onSignIn,
  access,
  busy,
}: ResourceCardProps) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`group flex h-full w-full flex-col gap-3.5 rounded-[14px] border bg-white p-[18px] text-left transition-all ${
          selected
            ? "border-rose-300 shadow-[0_10px_30px_-20px_rgba(225,29,72,0.55)] ring-1 ring-rose-200"
            : "border-[#E4E7F2] hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-[0_14px_32px_-24px_rgba(15,23,42,0.5)]"
        }`}
      >
        <CardBody
          resource={resource}
          variant="video"
          access={access}
          onPrimaryAction={onPrimaryAction}
          onSignIn={onSignIn}
          busy={busy}
        />
        <span className="mt-auto flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] text-sm font-semibold text-white group-hover:bg-[#1726C4]">
          <PlayCircle size={16} aria-hidden="true" />
          {selected ? "Now playing" : "Watch now"}
        </span>
      </button>
    </li>
  );
}

/**
 * A draft is not a student-facing state. The public queries already exclude
 * unpublished rows, so this covers the admin's optimistic insert and any page
 * rendered from a stale cache (06 §3.1).
 */
export default function ResourceCard(props: ResourceCardProps) {
  if (props.resource.is_published === false) return null;
  if (props.onOpen && props.variant === "document") {
    return <NotesResourceCard {...props} onOpen={props.onOpen} />;
  }
  return props.variant === "video" ? (
    <VideoResourceCard {...props} />
  ) : (
    <DocumentResourceCard {...props} />
  );
}

/**
 * The state an ungated item resolves to, used only to satisfy the type while the
 * dialog renders its own plain button. Never a coin state: no badge is drawn for
 * it and no request is made, which is what makes the feature inert while the
 * gate is off.
 */
export const UNGATED_ACCESS: ResolvedResourceAccess = {
  state: "price-unknown",
  price: null,
  balance: null,
  gap: 0,
  starterLeft: null,
  starterTotal: null,
  busy: false,
};
