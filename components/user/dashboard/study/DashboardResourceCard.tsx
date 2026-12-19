"use client";

import Link from "next/link";
import { Bookmark, Download, Eye, Pencil, Star } from "lucide-react";
import type { StudyResource } from "@/services/studyResourcesApi";
import { card, iconButton } from "@/components/user/dashboard/posts/postHelpers";

const STATUS: Record<string, { label: string; cls: string; note: string }> = {
  pending_review: {
    label: "In review",
    cls: "bg-[#FDF1E3] text-[#B45309]",
    note: "Only you can see this until it’s approved.",
  },
  approved: { label: "Approved", cls: "bg-[#E7F6EC] text-[#15803D]", note: "" },
  rejected: { label: "Rejected", cls: "bg-[#FDECEC] text-[#B91C1C]", note: "" },
};

interface Props {
  resource: StudyResource;
  /** Where "Open" goes: the public collection, searched for this title. */
  browseHref: string;
  /** Show the Save toggle (recommended and saved cards). */
  saved?: boolean;
  onToggleSave?: () => void;
  saveBusy?: boolean;
  /** Show the review state (my uploads). */
  showStatus?: boolean;
  onEdit?: () => void;
  isVideo?: boolean;
}

export default function DashboardResourceCard({
  resource: r,
  browseHref,
  saved,
  onToggleSave,
  saveBusy,
  showStatus,
  onEdit,
  isVideo,
}: Props) {
  const status = showStatus ? STATUS[r.approval_status ?? "approved"] : undefined;
  const open = `${browseHref}?q=${encodeURIComponent(r.title)}`;
  const meta = [r.subject, r.academic_year || r.year, r.board].filter(Boolean).join(" · ");
  return (
    <article className={`${card} flex flex-col gap-2.5 p-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
          {r.level && <span className="rounded-md bg-[#EEF0FF] px-2 py-0.5 text-[#0000F0]">{r.level}</span>}
          {r.faculty && <span className="rounded-md bg-[#F1F2F8] px-2 py-0.5 text-[#5B6178]">{r.faculty}</span>}
          {status && <span className={`rounded-md px-2 py-0.5 ${status.cls}`}>{status.label}</span>}
        </div>
        {onToggleSave && (
          <button
            type="button"
            disabled={saveBusy}
            aria-pressed={Boolean(saved)}
            aria-label={saved ? `Remove ${r.title} from saved` : `Save ${r.title}`}
            onClick={onToggleSave}
            className={`${iconButton} shrink-0 ${saved ? "text-[#0000F0]" : ""}`}
          >
            <Bookmark className="h-[18px] w-[18px]" fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        )}
      </div>
      <h3 className="text-[15px] font-bold leading-snug text-[#0B1035]">
        <Link href={open} className="hover:text-[#0000F0]">
          {r.title}
        </Link>
      </h3>
      {meta && <p className="text-[13px] text-[#5B6178]">{meta}</p>}
      {status?.note && <p className="text-[12.5px] text-[#5B6178]">{status.note}</p>}
      {r.approval_status === "rejected" && r.reject_reason && (
        <p className="rounded-lg bg-[#FDECEC] px-3 py-2 text-[13px] text-[#B91C1C]">{r.reject_reason}</p>
      )}
      <div className="mt-auto flex items-center gap-3 border-t border-[#EEF0F6] pt-3 text-[12.5px] text-[#5B6178]">
        {(r.rating ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-[#F59E0B]" fill="currentColor" aria-hidden="true" />
            {r.rating}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          {isVideo ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
          {isVideo ? (r.views ?? 0) : r.downloads}
        </span>
        {onEdit && r.approval_status === "pending_review" && (
          <button type="button" onClick={onEdit} className="ml-auto inline-flex items-center gap-1 font-semibold text-[#0000F0]">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit details
          </button>
        )}
      </div>
    </article>
  );
}
