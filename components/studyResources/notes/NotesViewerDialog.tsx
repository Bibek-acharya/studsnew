"use client";

/**
 * The notes viewer: opened from a notes card, it shows the public first-pages
 * sample (`/preview`), the coin-aware unlock/download action, ratings, save,
 * share and "Report Document". Only the first few pages are ever served; the
 * rest stays behind the same download gate as before.
 */
import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flag,
  Folder,
  Landmark,
  Lock,
  Share2,
  ThumbsDown,
  ThumbsUp,
  UploadCloud,
  X,
} from "lucide-react";
import ResourceAccessDialog from "@/components/coins/ResourceAccessDialog";
import type { ResolvedResourceAccess } from "@/components/coins/useCoinState";
import { coinsApi } from "@/services/coinsApi";
import {
  fetchStudyResourceFullDocument,
  fetchStudyResourcePreview,
  type StudyResource,
} from "@/services/studyResourcesApi";
import { isPreviewableResource } from "../ResourcePreviewButton";
import { UNGATED_ACCESS } from "../ResourceCard";
import { facultyVisual } from "../cardVisuals";
const PdfPage = dynamic(() => import("./PdfPage"), { ssr: false });
import ReportDialog from "./ReportDialog";

const ZMIN = 60;
const ZMAX = 150;
/** Mirrors PreviewSamplePages in studsback/internal/studyresources/preview.go. */
const SAMPLE_PAGES = 1;

type Preview =
  | { state: "loading" }
  | { state: "ready"; blob: Blob }
  | { state: "none"; message: string };

export default function NotesViewerDialog({
  resource,
  access,
  busy,
  signedIn,
  bookmarked,
  onToggleBookmark,
  onPrimaryAction,
  onSignIn,
  onUpload,
  onOpenReviews,
  onClose,
}: {
  resource: StudyResource;
  access: ResolvedResourceAccess | null;
  busy?: boolean;
  signedIn: boolean;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  onPrimaryAction: () => void;
  onSignIn: () => void;
  /** Opens the upload form; absent where this collection takes no uploads. */
  onUpload?: () => void;
  onOpenReviews: () => void;
  onClose: () => void;
}) {
  const visual = facultyVisual(resource.faculty);
  const previewable = isPreviewableResource(resource);
  const [preview, setPreview] = useState<Preview>(
    previewable
      ? { state: "loading" }
      : { state: "none", message: "A preview is not available for this file type." },
  );
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [info, setInfo] = useState(false);
  const [report, setReport] = useState(false);
  const [coins, setCoins] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const totalPages = resource.pages && resource.pages > 0 ? resource.pages : null;
  const [renderedPages, setRenderedPages] = useState<number | null>(null);
  const samplePages =
    renderedPages ?? Math.min(SAMPLE_PAGES, Math.max(1, (totalPages ?? SAMPLE_PAGES) - 1));
  const [fullAccess, setFullAccess] = useState(false);
  const gated = !fullAccess && access !== null && access.state !== "unlocked";

  useEffect(() => {
    if (!previewable) return;
    const controller = new AbortController();
    // A signed-in student who holds the file gets the whole document; anyone
    // else (or any failure) gets the one-page public sample.
    const loadFull = signedIn
      ? fetchStudyResourceFullDocument(resource.id, { signal: controller.signal })
      : Promise.resolve(null);
    loadFull
      .then((full) => {
        if (full && !controller.signal.aborted) {
          setFullAccess(true);
          setPreview({ state: "ready", blob: full });
          return null;
        }
        return fetchStudyResourcePreview(resource.id, { signal: controller.signal });
      })
      .then((outcome) => {
        if (!outcome || controller.signal.aborted) return;
        if (outcome.status === "ok") {
          // The bytes go straight to pdf.js; the page's CSP forbids fetching blob: URLs.
          URL.revokeObjectURL(outcome.blobUrl);
          setPreview({ state: "ready", blob: outcome.blob });
        } else {
          setPreview({ state: "none", message: outcome.message });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setPreview({ state: "none", message: "Could not load the preview. Check your connection and try again." });
      });
    return () => {
      controller.abort();
    };
  }, [resource.id, previewable, signedIn, access?.state]);

  useEffect(() => {
    if (!signedIn || access === null) return;
    void coinsApi.getBalance().then((b) => setCoins(b ? b.total_available : null));
  }, [signedIn, access]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !report) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, report]);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (navigator.share) await navigator.share({ title: resource.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* the share sheet was dismissed */
    }
  };

  const ghost =
    "flex h-10 items-center gap-2 rounded-[10px] border-0 bg-transparent px-3 text-sm font-semibold hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";
  const iconBtn =
    "flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E7F2] bg-white text-lg text-[#0B1035] hover:bg-[#EEF0F8] disabled:opacity-40";
  const meta = "inline-flex items-center gap-[7px]";
  const fileType = (resource.file_name?.split(".").pop() ?? "").toUpperCase();

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-[#0B1035]/55 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notes-viewer-title"
        className="flex h-[calc(100vh-48px)] max-h-[920px] w-full max-w-[1100px] flex-col overflow-hidden rounded-[18px] bg-white shadow-[0_30px_80px_rgba(11,16,53,0.35)]"
      >
        <div className="flex-none border-b border-[#E4E7F2]">
          <div className="flex items-start gap-3 px-5 pt-[18px]">
            <h2 id="notes-viewer-title" className="m-0 min-w-0 flex-1 text-[22px] font-bold leading-[1.28] text-[#0B1035]">
              {resource.title}
            </h2>
            {fileType && (
              <span
                className="inline-flex h-[26px] shrink-0 items-center rounded-full px-3 text-xs font-bold tracking-[0.02em]"
                style={{ background: visual.bg, color: visual.fg }}
              >
                {fileType}
              </span>
            )}
            <button type="button" aria-label="Close" onClick={onClose} className="-mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[#5B6178] hover:bg-[#EEF0F8]">
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-[26px] gap-y-2 px-5 pt-3 text-sm text-[#2E3450]">
            {(resource.course || resource.subject) && (
              <span className={meta}>
                <Folder size={15} aria-hidden="true" />
                {resource.course ? "Course" : "Subject"}: <strong className="font-semibold text-[#2433F5]">{resource.course || resource.subject}</strong>
              </span>
            )}
            {resource.board && (
              <span className={meta}>
                <Landmark size={15} aria-hidden="true" />
                University: <strong className="font-semibold text-[#2433F5]">{resource.board}</strong>
              </span>
            )}
            {(resource.academic_year || resource.year) && (
              <span className={meta}>
                <Calendar size={15} aria-hidden="true" />
                {resource.academic_year || resource.year}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 px-5 py-3.5">
            <span
              className={`contents [&>button]:h-11 [&>button]:rounded-full [&>button]:px-5 [&>button]:text-sm ${
                access === null ? "[&>button]:bg-[#2433F5] [&>button]:text-white" : ""
              }`}
            >
            <ResourceAccessDialog
              access={access ?? UNGATED_ACCESS}
              resource={resource}
              resourceType="study_resource"
              signInHref="/login"
              enabled={access !== null}
              busy={busy}
              onSignIn={onSignIn}
              onUnlocked={onPrimaryAction}
              onPlainAction={onPrimaryAction}
            />
            </span>
            <span className="min-w-2 flex-1" />
            <button type="button" aria-label="Helpful" onClick={onOpenReviews} className={`${ghost} text-[#16A34A]`}>
              <ThumbsUp size={16} fill="currentColor" aria-hidden="true" />
              <span className="text-[#0B1035]">
                {resource.rating && resource.reviews ? `${Math.round((resource.rating / 5) * 100)}% (${resource.reviews})` : "Rate"}
              </span>
            </button>
            <button type="button" aria-label="Not helpful" onClick={onOpenReviews} className={`${ghost} text-[#DC2626]`}>
              <ThumbsDown size={16} fill="currentColor" aria-hidden="true" />
            </button>
            <span className="h-6 w-px bg-[#E4E7F2]" />
            {coins !== null && (
              <Link href="/user/dashboard/coins" title="Open your coin centre" className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-[#ECEEFF] px-3 text-sm font-bold text-[#0000FF] no-underline">
                <Coins size={15} aria-hidden="true" />
                {coins}
              </Link>
            )}
            <button type="button" aria-pressed={bookmarked} onClick={onToggleBookmark} className={ghost} style={{ color: bookmarked ? "#2433F5" : "#0B1035" }}>
              <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} aria-hidden="true" />
              {bookmarked ? "Saved" : "Save"}
            </button>
            <button type="button" aria-label="Share" onClick={() => void share()} className={`${ghost} text-[#0B1035]`}>
              <Share2 size={17} aria-hidden="true" />
              {copied && <span className="text-xs">Link copied</span>}
            </button>
            <button
              type="button"
              aria-expanded={info}
              aria-label="About this document"
              onClick={() => setInfo((v) => !v)}
              className="flex h-10 items-center gap-1.5 rounded-full bg-[#EEF0F6] px-2.5 text-[#0B1035]"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#5B6178] text-xs font-bold italic text-white">i</span>
              <ChevronDown size={16} className={info ? "rotate-180" : ""} aria-hidden="true" />
            </button>
          </div>

          {info && (
            <div className="flex flex-col gap-2.5 border-t border-[#EEF0F6] px-5 pb-4 pt-1">
              <h3 className="mb-0 mt-3 text-base font-bold text-[#0B1035]">About this document</h3>
              <p className="m-0 text-sm leading-normal text-[#2E3450]">
                {resource.description || "No description was added for this document."}
              </p>
              <span className="text-[13px] font-semibold text-[#5B6178]">Category</span>
              <span className="text-sm text-[#0B1035]">
                {[resource.faculty, resource.level].filter(Boolean).join(" · ") || "Study Notes"}
              </span>
              <div className="mt-1 h-px bg-[#E4E7F2]" />
              <button
                type="button"
                onClick={() => setReport(true)}
                className="inline-flex min-h-9 items-center gap-2 self-start border-0 bg-transparent p-0 text-sm font-semibold text-[#DC2626]"
              >
                <Flag size={16} aria-hidden="true" />
                Report Document
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-none flex-wrap items-center justify-between gap-2 border-b border-[#E4E7F2] bg-[#FAFBFE] px-5 py-2">
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={iconBtn}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="min-w-[150px] text-center text-sm text-[#0B1035]">
              <strong>Page {page}</strong> of {samplePages}
              {!fullAccess && (gated || totalPages) ? <span className="text-[#5B6178]"> · sample{totalPages ? ` of ${totalPages}` : ""}</span> : null}
            </span>
            <button type="button" aria-label="Next page" disabled={page >= samplePages} onClick={() => setPage((p) => p + 1)} className={iconBtn}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Zoom out" disabled={zoom <= ZMIN} onClick={() => setZoom((z) => Math.max(ZMIN, z - 10))} className={iconBtn}>−</button>
            <span className="w-14 text-center text-sm font-semibold text-[#0B1035]">{zoom}%</span>
            <button type="button" aria-label="Zoom in" disabled={zoom >= ZMAX} onClick={() => setZoom((z) => Math.min(ZMAX, z + 10))} className={iconBtn}>+</button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 bg-[#EEF0F6]">
          {preview.state === "ready" && (
            <PdfPage
              blob={preview.blob}
              page={page}
              zoom={zoom}
              onLoaded={setRenderedPages}
              onError={() =>
                setPreview({ state: "none", message: "Could not display the preview." })
              }
            />
          )}
          {preview.state === "loading" && (
            <div className="flex flex-1 items-center justify-center text-sm text-[#5B6178]">Loading preview…</div>
          )}
          {preview.state === "none" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3.5 p-6 text-center text-[#5B6178]">
              <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white">
                <Lock size={30} aria-hidden="true" />
              </span>
              <p className="m-0 max-w-sm text-sm leading-normal">{preview.message}</p>
            </div>
          )}
          {gated && preview.state === "ready" && (
            <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-[#EEF0F6] via-[#EEF0F6]/90 to-transparent px-5 pb-5 pt-24">
              <div className="flex w-full max-w-[676px] flex-col items-center gap-3.5 rounded-2xl bg-[#0000FF] px-6 py-6 text-center text-white shadow-[0_20px_50px_rgba(0,0,255,0.35)]">
                <span className="flex items-center gap-2.5 text-2xl font-bold">
                  <Lock size={22} aria-hidden="true" />
                  This is a preview
                </span>
                <p className="m-0 text-base">
                  Unlock the whole document
                  {totalPages ? (
                    <>
                      {" "}and read <strong>all {totalPages} pages</strong>
                    </>
                  ) : null}
                  .
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {onUpload && (
                    <button
                      type="button"
                      onClick={onUpload}
                      className="flex h-[66px] items-center gap-3 rounded-full border-0 bg-white px-7 text-left text-[#0000FF]"
                    >
                      <UploadCloud size={22} aria-hidden="true" />
                      <span className="flex flex-col leading-tight">
                        <span className="text-xl font-bold">Upload</span>
                        <span className="text-[13px]">Share your documents to unlock</span>
                      </span>
                    </button>
                  )}
                  <a
                    href="/coins"
                    className="flex h-[66px] items-center gap-3 rounded-full border border-white/70 bg-transparent px-7 text-left text-white no-underline"
                  >
                    <Coins size={22} aria-hidden="true" />
                    <span className="flex flex-col leading-tight">
                      <span className="text-xl font-bold">Earn coins</span>
                      <span className="text-[13px]">How to earn coins?</span>
                    </span>
                  </a>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <div className="rounded-full bg-white p-1">
                    <ResourceAccessDialog
                      access={access ?? UNGATED_ACCESS}
                      resource={resource}
                      resourceType="study_resource"
                      signInHref="/login"
                      enabled={access !== null}
                      busy={busy}
                      onSignIn={onSignIn}
                      onUnlocked={onPrimaryAction}
                      onPlainAction={onPrimaryAction}
                    />
                  </div>
                  {!signedIn ? (
                    <span className="text-sm text-white/85">Sign in to unlock with your coins</span>
                  ) : coins !== null ? (
                    <span className="text-sm text-white/85">You have {coins} coins</span>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {report && (
        <ReportDialog
          resourceId={resource.id}
          title={resource.title}
          signedIn={signedIn}
          onSignIn={onSignIn}
          onClose={() => setReport(false)}
        />
      )}
    </div>
  );
}

