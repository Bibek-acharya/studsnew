"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { studentAdminApi, type Student } from "@/services/studentAdminApi";
import { fullName } from "./filters";
import { btn, field, primary } from "./ui";

export type ActionKind = "email" | "notification" | "warn" | "suspend" | "delete";
export interface Action { kind: ActionKind; targets: Student[]; audience?: string }

const WARNINGS: Record<string, string> = {
  "Spam or self-promotion": "We removed posts from your account that promote outside services. Please share only helpful study content.",
  "Copied or leaked content": "Content you shared appears to be copied from a paid source. Please upload only your own notes.",
  "Harassment or abusive language": "Your language towards other students broke our community rules. Please be respectful.",
  "Selling exam papers": "Selling or sharing leaked exam papers is not allowed on Studsphere.",
  "Fake or misleading profile": "Parts of your profile look inaccurate. Please correct them.",
  "Breaking community rules": "Your recent activity broke our community rules. Please read them before posting again.",
};
const REASONS = Object.keys(WARNINGS);

const TEMPLATES: Record<string, [string, string]> = {
  Blank: ["", ""],
  "New study resources": ["New study resources are here", "Hi {first_name},\n\nWe’ve added new notes, past questions and video lectures. Open Study Resources on your dashboard to start revising.\n\nTeam Studsphere"],
  "Finish your profile": ["{first_name}, finish your profile", "Hi {first_name},\n\nComplete your profile and upload your documents to get the verified tick.\n\nTeam Studsphere"],
  "Exam reminder": ["Your exams are coming: try a free mock test", "Hi {first_name},\n\nExams are close. Take a timed mock test this week to see what to revise.\n\nTeam Studsphere"],
};

const LINKS = { Dashboard: "/user/dashboard", "Study resources": "/study-resources/study-notes", Scholarships: "/scholarship-finder", Colleges: "/find-college", News: "/news" };

const TITLES: Record<ActionKind, string> = { email: "Send email", notification: "Send notification", warn: "Send warning", suspend: "Suspend account", delete: "Delete account" };

export default function ActionDialog({ action, onClose, onDone }: { action: Action; onClose: () => void; onDone: (message: string) => void }) {
  const { kind, targets } = action;
  const ids = targets.map((s) => s.id);
  const who = targets.length === 1 ? fullName(targets[0]) : `${targets.length} students`;
  const isMessage = kind === "email" || kind === "notification";

  const [title, setTitle] = useState("");
  const [body, setBody] = useState(kind === "warn" ? WARNINGS[REASONS[0]] : "");
  const [reason, setReason] = useState(REASONS[0]);
  const [days, setDays] = useState(7);
  const [link, setLink] = useState(LINKS.Dashboard);
  const [at, setAt] = useState("");
  const [skip, setSkip] = useState(true);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isMessage && !title.trim()) return setError("Add a title.");
    if ((isMessage || kind === "warn") && body.trim().length < 10) return setError("Write at least 10 characters.");
    if (at && new Date(at) <= new Date()) return setError("Choose a future date and time, or leave it empty.");
    setBusy(true);
    setError("");
    try {
      if (kind === "email" || kind === "notification") {
        await studentAdminApi.send({ kind, ids, title, body, link: kind === "notification" ? link : "", audience: action.audience ?? who, skip_opt_out: kind === "email" && skip, send_at: at ? new Date(at).toISOString() : null });
        onDone(at ? "Scheduled" : `Sent to ${who}`);
      } else if (kind === "warn") {
        await studentAdminApi.warn(ids, reason, body);
        onDone(`Warning sent to ${who}`);
      } else if (kind === "suspend") {
        await studentAdminApi.suspend(ids, reason, days);
        onDone(`${who} suspended`);
      } else {
        await studentAdminApi.remove(ids, reason);
        onDone(`${who} deleted`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const label = "flex flex-col gap-1.5 text-sm font-semibold text-[#2E3450]";
  return (
    <Modal open onClose={onClose} labelledBy="action-title" describedBy="action-who" panelClassName="!max-w-xl max-h-[90vh] overflow-y-auto">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <h2 id="action-title" className="text-xl font-bold text-[#0B1035]">{TITLES[kind]}</h2>
          <p id="action-who" className="text-sm text-[#5B6178]">To {who}</p>
        </div>

        {kind === "email" && (
          <label className={label}>
            Template
            <select className={field} defaultValue="Blank" onChange={(e) => { const [t, b] = TEMPLATES[e.target.value]; setTitle(t); setBody(b); }}>
              {Object.keys(TEMPLATES).map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        )}
        {!isMessage && (
          <label className={label}>
            Reason
            <select className={field} value={reason} onChange={(e) => { setReason(e.target.value); if (kind === "warn") setBody(WARNINGS[e.target.value]); }}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        )}
        {isMessage && (
          <label className={label}>
            {kind === "email" ? "Subject" : "Title"}
            <input data-modal-initial className={field} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
        )}
        {(isMessage || kind === "warn") && (
          <label className={label}>
            Message
            <textarea className={`${field} !h-36 py-2 font-normal`} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
            {isMessage && <span className="text-xs font-normal text-[#5B6178]">{"{first_name}"} is replaced with each student’s name.</span>}
          </label>
        )}
        {kind === "notification" && (
          <label className={label}>
            Opens
            <select className={field} value={link} onChange={(e) => setLink(e.target.value)}>
              {Object.entries(LINKS).map(([l, href]) => <option key={l} value={href}>{l}</option>)}
            </select>
          </label>
        )}
        {isMessage && (
          <label className={label}>
            Schedule for later (optional)
            <input type="datetime-local" className={field} value={at} onChange={(e) => setAt(e.target.value)} />
          </label>
        )}
        {kind === "email" && (
          <label className="flex items-center gap-2 text-sm text-[#2E3450]">
            <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} /> Skip students who turned off emails
          </label>
        )}
        {kind === "suspend" && (
          <label className={label}>
            Duration
            <select className={field} value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={0}>Permanent</option>
            </select>
          </label>
        )}
        {kind === "delete" && (
          <label className={label}>
            This removes {who} from Studsphere. Type DELETE to confirm.
            <input data-modal-initial className={field} value={typed} onChange={(e) => setTyped(e.target.value)} />
          </label>
        )}

        {error && <p role="alert" className="text-sm font-semibold text-[#B91C1C]">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={btn} onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy || (kind === "delete" && typed.trim() !== "DELETE")} className={kind === "delete" ? `${primary} !border-[#B91C1C] !bg-[#B91C1C]` : primary}>
            {busy ? "Working…" : TITLES[kind]}
          </button>
        </div>
      </form>
    </Modal>
  );
}
