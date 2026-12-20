"use client";

import React, { useState } from "react";
import { Check, Flag, X } from "lucide-react";
import { studyResourcesApi } from "@/services/studyResourcesApi";

export const REPORT_REASONS = [
  "Wrong or misleading content",
  "Not the document it claims to be",
  "Copyright or ownership problem",
  "Poor quality or unreadable scan",
  "Something else",
] as const;

export default function ReportDialog({
  resourceId,
  title,
  signedIn,
  onSignIn,
  onClose,
}: {
  resourceId: number;
  title: string;
  signedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!signedIn) return onSignIn();
    setBusy(true);
    setError(null);
    try {
      await studyResourcesApi.reportStudyResource(resourceId, reason, text);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[190] flex items-center justify-center bg-[#0B1035]/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="flex max-h-[calc(100vh-32px)] w-full max-w-[520px] flex-col overflow-y-auto rounded-[20px] bg-white shadow-[0_30px_80px_rgba(11,16,53,0.35)]"
      >
        <div className="flex items-center gap-3 px-[22px] pt-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECEC] text-[#DC2626]">
            <Flag size={20} aria-hidden="true" />
          </span>
          <h3 id="report-title" className="m-0 flex-1 text-lg font-bold text-[#0B1035]">
            Report this document
          </h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[#5B6178] hover:bg-[#EEF0F8]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center gap-3 px-[22px] pb-6 pt-6 text-center">
            <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#E7F6EC] text-[#15803D]">
              <Check size={28} aria-hidden="true" />
            </span>
            <h4 className="m-0 text-[17px] font-bold text-[#0B1035]">Report sent</h4>
            <p className="m-0 text-sm leading-normal text-[#5B6178]">
              Our moderation team will review this document. Thank you for keeping
              StudSphere safe.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-1.5 h-[46px] rounded-[10px] bg-[#2433F5] px-[22px] text-[15px] font-semibold text-white hover:bg-[#1726C4]"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-[22px] pb-[22px] pt-4">
            <p className="m-0 text-sm leading-normal text-[#5B6178]">
              Tell us what is wrong with{" "}
              <strong className="font-semibold text-[#0B1035]">{title}</strong>.
              Reports are anonymous to other students.
            </p>
            <div className="flex flex-col gap-2">
              <span id="report-reason" className="text-sm font-semibold text-[#0B1035]">
                Reason <span className="text-[#B91C1C]">*</span>
              </span>
              <div role="radiogroup" aria-labelledby="report-reason" className="flex flex-col gap-1.5">
                {REPORT_REASONS.map((label) => {
                  const on = reason === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setReason(label)}
                      className={`flex min-h-[46px] items-center gap-2.5 rounded-[10px] border px-3.5 text-left text-sm font-medium ${
                        on
                          ? "border-[#DC2626] bg-[#FDECEC] text-[#B91C1C]"
                          : "border-[#CDD2E4] bg-white text-[#0B1035]"
                      }`}
                    >
                      <span
                        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                          on ? "border-[#DC2626]" : "border-[#8A90A8]"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${on ? "bg-[#DC2626]" : "bg-transparent"}`} />
                      </span>
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-details" className="text-sm font-semibold text-[#0B1035]">
                More details <span className="font-normal text-[#5B6178]">(optional)</span>
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={300}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add anything that helps us check this faster"
                className="resize-y rounded-[10px] border border-[#CDD2E4] px-3.5 py-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
              />
              <span className="self-end text-xs text-[#5B6178]">{text.length}/300</span>
            </div>
            {error && (
              <p role="alert" className="m-0 rounded-[10px] bg-[#FDECEC] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C]">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2.5 border-t border-[#E4E7F2] pt-3.5">
              <button
                type="button"
                onClick={onClose}
                className="h-[46px] rounded-[10px] border border-[#CDD2E4] bg-white px-[18px] text-[15px] font-semibold text-[#0B1035] hover:bg-[#EEF0F8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!reason || busy}
                className="h-[46px] rounded-[10px] bg-[#DC2626] px-[22px] text-[15px] font-semibold text-white disabled:bg-[#E4A6A6]"
              >
                {busy ? "Sending…" : "Submit report"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
