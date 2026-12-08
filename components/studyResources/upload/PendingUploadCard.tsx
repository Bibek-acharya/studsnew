import React from "react";
import { Clock3, XCircle } from "lucide-react";
import { stripHtml } from "@/services/api";
import type { StudyResource } from "@/services/studyResourcesApi";

/**
 * The uploader's own submission, shown only to them at the top of the
 * collection until a moderator decides. A rejected one carries the reason,
 * because that is the only thing the student can act on.
 */
export default function PendingUploadCard({
  resource,
  onEdit,
}: {
  resource: StudyResource;
  onEdit: () => void;
}) {
  const rejected = resource.approval_status === "rejected";
  const meta = [resource.subject, resource.level].filter(Boolean).join(" · ");
  return (
    <article
      className={`flex min-w-0 flex-col gap-3 rounded-[14px] border-2 bg-white p-[17px] ${
        rejected ? "border-red-300" : "border-[#F59E0B]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-bold uppercase tracking-[0.06em] text-[#5B6178]">
          {meta || "Your upload"}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
            rejected ? "bg-red-50 text-red-700" : "bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {rejected ? (
            <XCircle size={12} aria-hidden="true" />
          ) : (
            <Clock3 size={12} aria-hidden="true" />
          )}
          {rejected ? "Not approved" : "In review"}
        </span>
      </div>
      <h3 className="m-0 text-base font-semibold leading-[1.35] text-[#0B1035]">
        {resource.title}
      </h3>
      {resource.description && (
        <p className="m-0 line-clamp-2 text-[13px] text-[#5B6178]">
          {stripHtml(resource.description)}
        </p>
      )}
      <div className="h-px bg-[#E4E7F2]" />
      {rejected ? (
        <p className="m-0 text-[13px] leading-relaxed text-red-700">
          {resource.reject_reason || "A moderator did not approve this upload."}{" "}
          You can upload a corrected version.
        </p>
      ) : (
        <>
          <p className="m-0 text-[13px] leading-relaxed text-[#5B6178]">
            Only you can see this until it&apos;s approved.
          </p>
          <button
            type="button"
            onClick={onEdit}
            className="h-11 rounded-[10px] border border-[#CDD2E4] bg-white text-sm font-semibold text-[#0B1035] hover:bg-[#EEF0F8]"
          >
            Edit details
          </button>
        </>
      )}
    </article>
  );
}
