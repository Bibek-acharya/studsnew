"use client";

import { useState } from "react";
import { studentAdminApi, type Student, type StudentMessage } from "@/services/studentAdminApi";
import { PROFILE_DOCUMENT_SLOTS } from "@/services/profileDocumentsApi";
import type { Action } from "./ActionDialog";
import { fullName, isPending } from "./filters";
import { DOC_TONE } from "./StudentDetail";
import { Avatar, btn, card, danger, day, Empty, field, Name, Pill, primary, StatusPill } from "./ui";

interface Shared {
  students: Student[];
  onView: (id: number) => void;
  onAction: (a: Action) => void;
  run: (work: Promise<void>, message: string) => Promise<void>;
}

export function ReportedStudents({ students, onView, onAction, run }: Shared) {
  const reported = students.filter((s) => s.reports.length).sort((a, b) => b.reports.length - a.reports.length);
  if (!reported.length) return <Empty title="No reported students" text="Reports on campus feed posts and study notes show up here." />;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#5B6178]">Students whose campus feed posts or study notes were reported. Review the reports, then dismiss, warn, suspend or delete.</p>
      {reported.map((s) => {
        const n = s.reports.length;
        return (
          <article key={s.id} className={`${card} flex flex-col gap-3 p-5`}>
            <div className="flex flex-wrap items-center gap-3">
              <Avatar student={s} />
              <div className="mr-auto">
                <strong className="mr-2 text-[#0B1035]"><Name student={s} /></strong>
                <StatusPill status={s.status} /> <Pill tone={n >= 5 ? "red" : n >= 3 ? "amber" : "grey"}>{n >= 5 ? "High" : n >= 3 ? "Medium" : "Low"} risk</Pill>
                <span className="block text-[13px] text-[#5B6178]">{n} open report{n > 1 ? "s" : ""} · {s.warnings} warning{s.warnings === 1 ? "" : "s"} so far</span>
              </div>
              <button type="button" className={btn} onClick={() => onView(s.id)}>View profile</button>
              <button type="button" className={btn} onClick={() => void run(studentAdminApi.dismiss(s.id), `Reports dismissed for ${fullName(s)}`)}>Dismiss</button>
              <button type="button" className={btn} onClick={() => onAction({ kind: "warn", targets: [s] })}>Warn</button>
              {s.status === "suspended"
                ? <button type="button" className={btn} onClick={() => void run(studentAdminApi.lift(s.id), "Suspension lifted")}>Lift suspension</button>
                : <button type="button" className={btn} onClick={() => onAction({ kind: "suspend", targets: [s] })}>Suspend</button>}
              <button type="button" className={danger} onClick={() => onAction({ kind: "delete", targets: [s] })}>Delete</button>
            </div>
            {s.reports.slice(0, 3).map((r) => (
              <div key={`${r.source}-${r.id}`} className="rounded-xl bg-[#F6F7FB] p-3 text-sm">
                <strong className="text-[#0B1035]">{r.reason}</strong>
                {r.detail && <span className="block">{r.detail}</span>}
                <span className="block text-[13px] text-[#5B6178]">{r.where} · reported by {r.by || "a student"} · {day(r.created_at)}</span>
              </div>
            ))}
            {n > 3 && <button type="button" className="self-start text-sm font-semibold text-[#0000F0]" onClick={() => onView(s.id)}>+{n - 3} more on the profile</button>}
          </article>
        );
      })}
    </div>
  );
}

export function VerificationRequests({ students, onView, run }: Shared) {
  const [q, setQ] = useState("");
  const waiting = students.filter(isPending);
  const shown = waiting.filter((s) => `${fullName(s)} ${s.id}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto text-sm text-[#5B6178]"><strong className="text-[#0B1035]">{waiting.length} student{waiting.length === 1 ? "" : "s"}</strong> waiting for their documents to be checked.</p>
        <input type="search" aria-label="Search requests" placeholder="Search name or ID" className={`${field} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!shown.length && <Empty title="No verification requests" text="Document uploads from student profiles show up here." />}
      {shown.map((s) => (
        <article key={s.id} className={`${card} flex flex-wrap items-center gap-3 p-5`}>
          <Avatar student={s} />
          <div className="mr-auto min-w-0 basis-64">
            <strong className="text-[#0B1035]"><Name student={s} /></strong>
            <span className="block text-[13px] text-[#5B6178]">{[s.level, s.institution, s.district, `Profile ${s.completion}%`, `Joined ${day(s.joined_at)}`].filter(Boolean).join(" · ")}</span>
            <span className="mt-2 flex flex-wrap gap-1.5">
              {PROFILE_DOCUMENT_SLOTS.map(({ type, label }) => {
                const d = s.docs[type];
                return d ? <Pill key={type} tone={DOC_TONE[d.status]}>{label}: {d.status}</Pill> : null;
              })}
            </span>
          </div>
          <button type="button" className={btn} onClick={() => onView(s.id)}>Review documents</button>
          <button type="button" className={btn} onClick={() => void run(studentAdminApi.review(s.id, false), `Asked ${s.first_name} to upload again`)}>Ask to re-upload</button>
          <button type="button" className={primary} onClick={() => void run(studentAdminApi.review(s.id, true), `${fullName(s)}’s documents verified`)}>Verify all</button>
        </article>
      ))}
    </div>
  );
}

const TABS = ["All", "Emails", "Notifications", "Scheduled"] as const;

export function Messages({ students, messages, onAction, run }: Shared & { messages: StudentMessage[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const list = messages.filter((m) => tab === "All" || (tab === "Emails" && m.kind === "email") || (tab === "Notifications" && m.kind === "notification") || (tab === "Scheduled" && m.status === "Scheduled"));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <div role="group" aria-label="Show" className="mr-auto flex gap-1.5">
          {TABS.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={tab === t ? primary : btn}>{t}</button>)}
        </div>
        <button type="button" className={btn} disabled={!students.length} onClick={() => onAction({ kind: "notification", targets: students, audience: "All students" })}>New notification</button>
        <button type="button" className={primary} disabled={!students.length} onClick={() => onAction({ kind: "email", targets: students, audience: "All students" })}>New email</button>
      </div>
      {!list.length ? (
        <Empty title="Nothing sent yet" text="Emails and notifications you send to students are listed here." />
      ) : (
        <section className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs font-bold uppercase text-[#5B6178]">
              <tr className="border-b border-[#E4E7F2]">{["Message", "Audience", "Recipients", "Sent / scheduled", "Status", ""].map((h, i) => <th key={i} className="p-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id} className="border-b border-[#EEF0F6] last:border-0">
                  <td className="p-3"><strong className="text-[#0B1035]">{m.title}</strong><span className="block text-[13px] capitalize text-[#5B6178]">{m.kind}</span></td>
                  <td className="p-3">{m.audience}</td>
                  <td className="p-3">{m.recipients}</td>
                  <td className="p-3">{new Date(m.send_at).toLocaleString()}</td>
                  <td className="p-3"><Pill tone={m.status === "Sent" ? "green" : m.status === "Cancelled" ? "grey" : "amber"}>{m.status}</Pill></td>
                  <td className="p-3">{m.status === "Scheduled" && <button type="button" className={btn} onClick={() => void run(studentAdminApi.cancel(m.id), "Scheduled send cancelled")}>Cancel</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
