"use client";

/**
 * The notes viewer: opened from a notes card, it shows the public first-pages
 * sample (`/preview`), the lock system (page rail, unlock panel, coins pop-up),
 * ratings, save, share and "Report Document". Only the first few pages are ever
 * served; the rest stays behind the same download gate as before.
 */
import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  Flag,
  Folder,
  Info,
  Landmark,
  Lock,
  Share,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { ResolvedResourceAccess } from "@/components/coins/useCoinState";
import {
  coinsApi,
  newIdempotencyKey,
  type InsufficientCoinsData,
} from "@/services/coinsApi";
import {
  fetchStudyResourceFullDocument,
  fetchStudyResourcePreview,
  type StudyResource,
} from "@/services/studyResourcesApi";
import { isPreviewableResource } from "../ResourcePreviewButton";
import { facultyVisual } from "../cardVisuals";
const PdfPages = dynamic(() => import("./PdfPage"), { ssr: false });
import Modal from "@/components/ui/Modal";
import ReportDialog from "./ReportDialog";
import {
  COIN_CENTRE_HREF,
  CoinsModal,
  LockedPage,
  PageRail,
  PreviewStrip,
  UnlockPanel,
  UnlockToast,
} from "./LockViews";

const ZMIN = 60;
const ZMAX = 150;
/** Mirrors PreviewSamplePages in studsback/internal/studyresources/preview.go. */
const SAMPLE_PAGES = 3;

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
  onUnlocked,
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
  /** Coins moved (or the file was already held): the list can drop its lock. */
  onUnlocked?: () => void;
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
  const [confirming, setConfirming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const totalPages = resource.pages && resource.pages > 0 ? resource.pages : null;
  const [renderedPages, setRenderedPages] = useState<number | null>(null);
  const [fullAccess, setFullAccess] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [shortfall, setShortfall] = useState<InsufficientCoinsData | null>(null);
  const [toast, setToast] = useState<{ title: string; sub: string; failed?: boolean } | null>(null);
  // One key per attempt, reused by a retry, so a dropped connection cannot
  // charge twice.
  const unlockKey = useRef("");
  const unlocking = useRef(false);

  const freePages = renderedPages ?? Math.min(SAMPLE_PAGES, Math.max(1, (totalPages ?? SAMPLE_PAGES + 1) - 1));
  // A signed-out list carries no access block, but the rest of a longer file is
  // still out of reach until they sign in.
  const locked =
    !unlocked &&
    !fullAccess &&
    (access ? access.state !== "unlocked" : !signedIn && (totalPages ?? 0) > freePages);
  const pageCount = fullAccess ? freePages : locked ? Math.max(totalPages ?? 0, freePages) : freePages;
  const price = access?.price ?? null;
  const starter = access?.state === "starter-eligible";
  const cost = starter ? "free" : price === null ? "coins" : `${price} coins`;
  const note = !signedIn
    ? "Sign in to unlock"
    : starter
      ? `${access?.starterLeft} starter unlocks left`
      : coins === null || price === null
        ? ""
        : coins >= price
          ? `You have ${coins} coins`
          : `You need ${price - coins} more coins`;

  const goTo = (n: number) => {
    setPage(n);
    scrollRef.current?.querySelector(`[data-page="${n}"]`)?.scrollIntoView?.({ block: "start" });
  };

  // The current page is the last one that starts above the upper third.
  const onScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    const { top, height } = box.getBoundingClientRect();
    let current = 1;
    box.querySelectorAll<HTMLElement>("[data-page]").forEach((el) => {
      if (el.getBoundingClientRect().top <= top + height / 3) current = Number(el.dataset.page);
    });
    setPage(current);
  };

  // Nothing is spent on the first press: coins only move from the dialog.
  const askUnlock = () => {
    if (!signedIn) return onSignIn();
    setConfirming(true);
    void coinsApi.getBalance().then((b) => setCoins(b ? b.total_available : null));
  };

  const unlock = async () => {
    setConfirming(false);
    if (unlocking.current) return;
    unlocking.current = true;
    unlockKey.current ||= newIdempotencyKey();
    const outcome = await coinsApi.unlock({
      resourceType: "study_resource",
      resourceId: resource.id,
      idempotencyKey: unlockKey.current,
    });
    unlocking.current = false;
    if (outcome.status === "unlocked") {
      unlockKey.current = "";
      setUnlocked(true);
      setRenderedPages(null);
      setPreview({ state: "loading" });
      setCoins(outcome.balanceAfter);
      setToast({
        title: outcome.alreadyUnlocked
          ? "Already unlocked"
          : outcome.usedAllowance
            ? "Unlocked with a starter unlock"
            : `Unlocked with ${outcome.coinsPaid} coins`,
        sub: totalPages
          ? `All ${totalPages} pages are yours to read and download.`
          : "The whole document is yours to read and download.",
      });
      onUnlocked?.();
    } else if (outcome.status === "insufficient" || outcome.status === "allowance-expired") {
      unlockKey.current = "";
      setShortfall(outcome.data);
    } else if (outcome.status === "unauthenticated") {
      onSignIn();
    } else {
      setToast({
        title: "That unlock did not complete",
        sub: "Nothing was spent and your balance has not changed.",
        failed: true,
      });
    }
  };

  useEffect(() => {
    if (!previewable) return;
    const controller = new AbortController();
    // A signed-in student who holds the file gets the whole document; anyone
    // else (or any failure) gets the public sample.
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
  }, [resource.id, previewable, signedIn, access?.state, unlocked]);

  useEffect(() => {
    if (!signedIn || access === null) return;
    void coinsApi.getBalance().then((b) => setCoins(b ? b.total_available : null));
  }, [signedIn, access]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || report || confirming) return;
      if (shortfall) setShortfall(null);
      else onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, report, shortfall, confirming]);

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
            {locked ? (
              <button type="button" onClick={askUnlock} className="inline-flex h-11 items-center gap-2 rounded-full border-0 bg-[#0000FF] px-5 text-sm font-semibold text-white">
                <Lock size={16} aria-hidden="true" />
                Unlock · {cost}
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={onPrimaryAction} className="inline-flex h-11 items-center gap-2 rounded-full border-0 bg-[#2433F5] px-5 text-sm font-semibold text-white">
                <Download size={16} aria-hidden="true" />
                Download
              </button>
            )}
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
              <Link href={COIN_CENTRE_HREF} title="Open your coin centre" className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-[#ECEEFF] px-3 text-sm font-bold text-[#0000FF] no-underline">
                <CircleDollarSign size={15} aria-hidden="true" />
                {coins}
              </Link>
            )}
            <button type="button" aria-pressed={bookmarked} onClick={onToggleBookmark} className={ghost} style={{ color: bookmarked ? "#2433F5" : "#0B1035" }}>
              <Bookmark size={17} fill={bookmarked ? "currentColor" : "none"} aria-hidden="true" />
              {bookmarked ? "Saved" : "Save"}
            </button>
            <button type="button" aria-label="Share" onClick={() => void share()} className={`${ghost} text-[#0B1035]`}>
              <Share size={16} aria-hidden="true" />
              {copied && <span className="text-xs">Link copied</span>}
            </button>
            <button
              type="button"
              aria-expanded={info}
              aria-label="About this document"
              onClick={() => setInfo((v) => !v)}
              className={`${ghost} text-[#0B1035]`}
            >
              <Info size={16} aria-hidden="true" />
              Details
              <ChevronDown size={15} className={`text-[#8A90A8] ${info ? "rotate-180" : ""}`} aria-hidden="true" />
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

        {locked && pageCount > freePages && (
          <PreviewStrip freePages={freePages} total={pageCount} cost={cost} coins={coins} />
        )}

        <div className="flex flex-none flex-wrap items-center justify-between gap-2 border-b border-[#E4E7F2] bg-[#FAFBFE] px-5 py-2">
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => goTo(page - 1)} className={iconBtn}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="min-w-[150px] text-center text-sm text-[#0B1035]">
              <strong>Page {page}</strong> of {pageCount}
            </span>
            <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => goTo(page + 1)} className={iconBtn}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Zoom out" disabled={zoom <= ZMIN} onClick={() => setZoom((z) => Math.max(ZMIN, z - 10))} className={iconBtn}>−</button>
            <span className="w-14 text-center text-sm font-semibold text-[#0B1035]">{zoom}%</span>
            <button type="button" aria-label="Zoom in" disabled={zoom >= ZMAX} onClick={() => setZoom((z) => Math.min(ZMAX, z + 10))} className={iconBtn}>+</button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 bg-[#E9EBF3]">
          <PageRail total={pageCount} freePages={freePages} locked={locked} page={page} onSelect={goTo} />
          <div
            ref={scrollRef}
            onScroll={onScroll}
            tabIndex={0}
            aria-label="Document"
            className="min-w-0 flex-1 overflow-auto"
          >
            {preview.state === "ready" && (
              <PdfPages
                blob={preview.blob}
                zoom={zoom}
                onLoaded={setRenderedPages}
                onError={() =>
                  setPreview({ state: "none", message: "Could not display the preview." })
                }
              />
            )}
            {preview.state === "loading" && (
              <div data-page={1} className="flex h-full items-center justify-center text-sm text-[#5B6178]">Loading preview…</div>
            )}
            {preview.state === "none" && (
              <div data-page={1} className="flex h-full flex-col items-center justify-center gap-3.5 p-6 pb-52 text-center text-[#5B6178]">
                <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white">
                  <Lock size={30} aria-hidden="true" />
                </span>
                <p className="m-0 max-w-sm text-sm leading-normal">{preview.message}</p>
              </div>
            )}
            {locked &&
              Array.from({ length: pageCount - freePages }, (_, i) => freePages + 1 + i).map((n) => (
                <LockedPage key={n} page={n} freePages={freePages} cost={cost} note={note} zoom={zoom} onUnlock={askUnlock} />
              ))}
            {/* Room to scroll the last page clear of the unlock panel. */}
            <div className={locked ? "h-[233px]" : "h-7"} aria-hidden="true" />
          </div>
          {locked && (
            <UnlockPanel total={totalPages} cost={cost} note={note} onUnlock={askUnlock} onUpload={onUpload} />
          )}
        </div>
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        labelledBy="notes-unlock-title"
        describedBy="notes-unlock-body"
      >
        <h2 id="notes-unlock-title" className="m-0 text-lg font-semibold text-gray-900">
          {starter ? "Use a starter unlock?" : "Unlock this document?"}
        </h2>
        <p id="notes-unlock-body" className="mb-0 mt-2 text-sm leading-6 text-gray-500">
          {starter
            ? `This uses 1 of your ${access?.starterLeft} remaining starter unlocks.`
            : `This will spend ${cost}.`}
          {!starter && coins !== null && price !== null && coins >= price
            ? ` Your balance goes from ${coins} to ${coins - price}.`
            : ""}
        </p>
        <div className="mt-6 flex gap-2.5">
          <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-md bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-200">
            Not now
          </button>
          <button type="button" data-modal-initial onClick={() => void unlock()} className="flex-1 rounded-md bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">
            Confirm unlock
          </button>
        </div>
      </Modal>
      {shortfall && <CoinsModal data={shortfall} onClose={() => setShortfall(null)} />}
      {toast && <UnlockToast {...toast} onClose={() => setToast(null)} />}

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

