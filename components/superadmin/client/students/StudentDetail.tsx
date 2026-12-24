"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { studentAdminApi, type Student, type StudentDetail as Detail } from "@/services/studentAdminApi";
import { PROFILE_DOCUMENT_SLOTS } from "@/services/profileDocumentsApi";
import type { Action, ActionKind } from "./ActionDialog";
import { studentCode } from "./filters";
import { Avatar, btn, card, danger, day, field, Name, Pill, primary, StatusPill } from "./ui";

interface Props {
  id: number;
  version: number; // bumps when a dialog changes something
  onBack: () => void;
  onAction: (a: Action) => void;
  run: (work: Promise<void>, message: string) => Promise<void>;
  onView: (studentId: number, docId: number) => void;
}

export const DOC_TONE = { verified: "green", pending: "amber", rejected: "red" } as const;

function Facts({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className={`${card} p-5`}>
      <h3 className="mb-3 text-base font-bold text-[#0B1035]">{title}</h3>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs font-semibold text-[#5B6178]">{k}</dt>
            <dd className="text-sm text-[#0B1035]">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Opens a clean page holding only the profile, ready to print or save as PDF. */
function printProfile(node: HTMLElement) {
  const win = window.open("", "_blank");
  if (!win) return;
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => win.document.head.appendChild(el.cloneNode(true)));
  const copy = node.cloneNode(true) as HTMLElement;
  copy.hidden = false;
  win.document.body.appendChild(copy);
  win.document.body.className = "p-6";
  setTimeout(() => win.print(), 500);
}

export default function StudentDetail({ id, version, onBack, onAction, run, onView }: Props) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(0);
  const [note, setNote] = useState("");
  const sheet = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    studentAdminApi.detail(id).then((d) => { setData(d); setError(""); }).catch((e: Error) => setError(e.message));
  }, [id]);
  useEffect(load, [load, version]);

  if (error) return <p role="alert" className="text-sm text-[#B91C1C]">{error} <button type="button" className={btn} onClick={load}>Retry</button></p>;
  if (!data) return <p className="text-sm text-[#5B6178]">Loading profile…</p>;

  const s: Student = data.student;
  const act = (kind: ActionKind) => () => onAction({ kind, targets: [s] });
  const open = s.reports.filter((r) => r.open);
  const tabs = ["Overview", "Academic", "Documents", "Activity", `Reports & warnings (${open.length + data.warnings.length})`, `Admin notes (${data.notes.length})`];
  const then = (work: Promise<void>, message: string) => run(work, message).then(load);

  return (
    <div className="flex flex-col gap-4">
      <button type="button" className={`${btn} self-start`} onClick={onBack}><ArrowLeft className="h-4 w-4" /> Back</button>

      <section className={`${card} flex flex-wrap items-center gap-4 p-5`}>
        <Avatar student={s} size={64} />
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-[#0B1035]"><span><Name student={s} /></span><StatusPill status={s.status} /></h2>
          <p className="text-sm text-[#5B6178]">{[studentCode(s), s.level, s.programme, s.institution].filter(Boolean).join(" · ")}</p>
          <p className="text-sm text-[#5B6178]">{[s.email, s.phone, [s.district, s.province].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={() => sheet.current && printProfile(sheet.current)}>Download profile</button>
          <button type="button" className={btn} onClick={act("notification")}>Notify</button>
          <button type="button" className={primary} onClick={act("email")}>Email</button>
          <button type="button" className={btn} onClick={act("warn")}>Warn</button>
          {s.status === "suspended"
            ? <button type="button" className={btn} onClick={() => then(studentAdminApi.lift(s.id), "Suspension lifted")}>Lift suspension</button>
            : <button type="button" className={btn} onClick={act("suspend")}>Suspend</button>}
          <button type="button" className={danger} onClick={act("delete")}>Delete</button>
        </div>
      </section>

      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-[#E4E7F2]">
        {tabs.map((t, i) => (
          <button key={t} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${tab === i ? "border-[#0000F0] text-[#0000F0]" : "border-transparent text-[#5B6178]"}`}>{t}</button>
        ))}
      </div>

      {/* Always mounted: "Download profile" prints it from any tab. */}
        <div ref={sheet} hidden={tab !== 0} className={tab === 0 ? "flex flex-col gap-4" : undefined}>
          <Facts title="Personal information" rows={[["Name", <Name key="n" student={s} />], ["Email", s.email], ["Phone", s.phone], ["Date of birth", data.date_of_birth], ["Gender", data.gender], ["Nationality", data.nationality], ["District", s.district], ["Province", s.province], ["Bio", data.bio]]} />
          <Facts title="Account" rows={[["Student ID", studentCode(s)], ["Profile completion", `${s.completion}%`], ["Verified tick", s.verified ? "Yes" : "No"], ["Joined", day(s.joined_at)], ["Last sign-in", day(s.last_login_at)], ["Suspended until", s.status === "suspended" ? (s.suspended_until ? day(s.suspended_until) : "Permanent") : ""]]} />
          {data.preferences?.preferences && (
            <Facts title="Preferences" rows={Object.entries(data.preferences.preferences).map(([k, v]) => [k.replace(/_/g, " "), Array.isArray(v) ? v.join(", ") : String(v ?? "")])} />
          )}
        </div>

      {tab === 1 && (data.education.length
        ? data.education.map((e) => <Facts key={e.id} title={e.level || "Education"} rows={[["Institution", e.institution_name], ["Board / university", e.board_university], ["Stream", e.stream], ["Years", [e.start_year, e.end_year].filter(Boolean).join(" – ")], [e.grading_system || "Grade", e.grade]]} />)
        : <p className="text-sm text-[#5B6178]">No education added yet.</p>)}

      {tab === 2 && (
        <ul className={`${card} divide-y divide-[#EEF0F6]`}>
          {PROFILE_DOCUMENT_SLOTS.map(({ type, label }) => {
            const doc = s.docs[type];
            return (
              <li key={type} className="flex flex-wrap items-center gap-3 p-4">
                <span className="mr-auto text-sm font-semibold text-[#0B1035]">{label}<span className="block text-[13px] font-normal text-[#5B6178]">{doc?.file_name}</span></span>
                {doc ? <Pill tone={DOC_TONE[doc.status]}>{doc.status}</Pill> : <Pill tone="grey">missing</Pill>}
                {doc && <button type="button" className={btn} onClick={() => onView(s.id, doc.id)}>View</button>}
                {doc && doc.status !== "rejected" && <button type="button" className={danger} onClick={() => then(studentAdminApi.review(s.id, false, doc.id), `${label} rejected`)}>Reject</button>}
                {doc && doc.status !== "verified" && <button type="button" className={primary} onClick={() => then(studentAdminApi.review(s.id, true, doc.id), `${label} verified`)}>Verify</button>}
              </li>
            );
          })}
        </ul>
      )}

      {tab === 3 && (
        <ol className={`${card} divide-y divide-[#EEF0F6]`}>
          {data.activity.map((a, i) => <li key={i} className="p-4 text-sm"><strong className="text-[#0B1035]">{a.title}</strong><span className="block text-[13px] text-[#5B6178]">{a.kind} · {day(a.created_at)}</span></li>)}
          {!data.activity.length && <li className="p-4 text-sm text-[#5B6178]">No posts or uploads yet.</li>}
        </ol>
      )}

      {tab === 4 && (
        <>
          <section className={`${card} flex flex-col gap-3 p-5`}>
            <div className="flex items-center">
              <h3 className="mr-auto text-base font-bold text-[#0B1035]">Reports from other students</h3>
              {open.length > 0 && <button type="button" className={btn} onClick={() => then(studentAdminApi.dismiss(s.id), "Reports marked as reviewed")}>Mark all reviewed</button>}
            </div>
            {!s.reports.length && <p className="text-sm text-[#5B6178]">No one has reported this student.</p>}
            {s.reports.map((r) => (
              <div key={`${r.source}-${r.id}`} className="rounded-xl border border-[#E4E7F2] p-3 text-sm">
                <strong className="mr-2 text-[#0B1035]">{r.reason}</strong><Pill tone={r.open ? "amber" : "grey"}>{r.open ? "Open" : "Reviewed"}</Pill>
                {r.detail && <span className="block">{r.detail}</span>}
                <span className="block text-[13px] text-[#5B6178]">{r.where} · reported by {r.by || "a student"} · {day(r.created_at)}</span>
              </div>
            ))}
          </section>
          <section className={`${card} flex flex-col gap-3 p-5`}>
            <h3 className="text-base font-bold text-[#0B1035]">Warnings sent</h3>
            {!data.warnings.length && <p className="text-sm text-[#5B6178]">No warnings yet.</p>}
            {data.warnings.map((w) => <p key={w.id} className="text-sm"><strong className="text-[#0B1035]">{w.reason}</strong><span className="block text-[13px] text-[#5B6178]">{day(w.created_at)} · by {w.by}</span></p>)}
          </section>
        </>
      )}

      {tab === 5 && (
        <section className={`${card} flex flex-col gap-3 p-5`}>
          <p className="text-[13px] text-[#5B6178]">Only admins can see these notes.</p>
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) void then(studentAdminApi.addNote(s.id, note), "Note added").then(() => setNote("")); }}>
            <textarea aria-label="New note" className={`${field} !h-24 py-2`} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="submit" className={`${primary} self-start`} disabled={!note.trim()}>Add note</button>
          </form>
          {data.notes.map((n) => <p key={n.id} className="border-t border-[#EEF0F6] pt-3 text-sm"><strong>{n.by}</strong> · {day(n.created_at)}<span className="block whitespace-pre-wrap">{n.text}</span></p>)}
        </section>
      )}
    </div>
  );
}
