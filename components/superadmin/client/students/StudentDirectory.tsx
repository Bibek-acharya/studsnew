"use client";

import { useState } from "react";
import { Bell, Download, Eye, Mail, Search } from "lucide-react";
import type { Student } from "@/services/studentAdminApi";
import type { Action } from "./ActionDialog";
import { applyFilters, COMPLETION, type Filters, FLAGS, fullName, isPending, NO_FILTERS, SORT_OPTIONS, STATUS_LABEL, toCsv } from "./filters";
import { Avatar, btn, card, day, Empty, field, Name, Pill, primary, StatusPill } from "./ui";

interface Props {
  students: Student[];
  onView: (id: number) => void;
  onAction: (a: Action) => void;
}

const distinct = (list: Student[], key: "level" | "programme" | "province" | "district") => [...new Set(list.map((s) => s[key]).filter(Boolean))].sort();

function download(students: Student[]) {
  const url = URL.createObjectURL(new Blob(["﻿" + toCsv(students)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "students.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export default function StudentDirectory({ students, onView, onAction }: Props) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [selected, setSelected] = useState<number[]>([]);

  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
    setSelected([]);
  };

  const list = applyFilters(students, filters);
  const pages = Math.max(1, Math.ceil(list.length / per));
  const current = Math.min(page, pages);
  const rows = list.slice((current - 1) * per, current * per);
  const picked = students.filter((s) => selected.includes(s.id));
  const allPicked = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const active = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const audience = [filters.level, filters.programme, filters.district || filters.province, filters.status, filters.completion, filters.flag].filter(Boolean).join(" · ") || (filters.q ? "Search results" : "All students");

  const select = (label: string, key: keyof Filters, options: string[], text?: (v: string) => string) => (
    <label className="flex min-w-[150px] flex-1 flex-col gap-1 text-xs font-semibold text-[#5B6178]">
      {label}
      <select className={field} value={filters[key]} onChange={(e) => set({ [key]: e.target.value })}>
        {key !== "sort" && <option value="">All</option>}
        {options.map((o) => <option key={o} value={o}>{text ? text(o) : o}</option>)}
      </select>
    </label>
  );

  const stats: [string, number, Partial<Filters>][] = [
    ["All students", students.length, {}],
    ["Verified", students.filter((s) => s.verified).length, { flag: "Verified" }],
    ["Waiting for verification", students.filter(isPending).length, { flag: "Waiting for verification" }],
    ["Reported", students.filter((s) => s.reports.length).length, { flag: "Has open reports" }],
    ["Suspended", students.filter((s) => s.status === "suspended").length, { status: "suspended" }],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([label, n, patch]) => (
          <button key={label} type="button" onClick={() => set({ ...NO_FILTERS, ...patch })} className={`${card} p-4 text-left hover:border-[#0000F0]`}>
            <span className="block text-[13px] font-semibold text-[#5B6178]">{label}</span>
            <span className="text-2xl font-bold text-[#0B1035]">{n}</span>
          </button>
        ))}
      </div>

      <section className={`${card} flex flex-col gap-3 p-4`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search aria-hidden="true" className="absolute left-3 top-3.5 h-4 w-4 text-[#5B6178]" />
            <input type="search" aria-label="Search students" placeholder="Search name, email, phone, ID or college" className={`${field} pl-9`} value={filters.q} onChange={(e) => set({ q: e.target.value })} />
          </div>
          <button type="button" className={btn} disabled={!list.length} onClick={() => download(picked.length ? picked : list)}><Download className="h-4 w-4" /> Export</button>
          <button type="button" className={btn} disabled={!list.length} onClick={() => onAction({ kind: "notification", targets: list, audience })}><Bell className="h-4 w-4" /> Send notification</button>
          <button type="button" className={primary} disabled={!list.length} onClick={() => onAction({ kind: "email", targets: list, audience })}><Mail className="h-4 w-4" /> Send email</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {select("Level", "level", distinct(students, "level"))}
          {select("Programme", "programme", distinct(students, "programme"))}
          {select("Province", "province", distinct(students, "province"))}
          {select("District", "district", distinct(students, "district"))}
          {select("Profile completion", "completion", Object.keys(COMPLETION))}
          {select("Account status", "status", Object.keys(STATUS_LABEL), (v) => STATUS_LABEL[v])}
          {select("Reports & verification", "flag", Object.keys(FLAGS))}
          {select("Sort", "sort", SORT_OPTIONS)}
        </div>
        {active && <button type="button" className="self-start text-sm font-semibold text-[#0000F0]" onClick={() => set(NO_FILTERS)}>Clear filters</button>}
      </section>

      {picked.length > 0 && (
        <div role="region" aria-label="Bulk actions" className={`${card} flex flex-wrap items-center gap-2 p-3`}>
          <strong className="mr-auto text-sm text-[#0B1035]">{picked.length} selected</strong>
          {(["email", "notification", "warn", "suspend"] as const).map((kind) => (
            <button key={kind} type="button" className={`${btn} capitalize`} onClick={() => onAction({ kind, targets: picked, audience: "Selected students" })}>{kind === "notification" ? "Notify" : kind}</button>
          ))}
          <button type="button" className={btn} onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {!rows.length ? (
        <Empty title="No students match these filters" text="Try a different search, or clear the filters to see everyone." />
      ) : (
        <section className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="text-xs font-bold uppercase text-[#5B6178]">
              <tr className="border-b border-[#E4E7F2]">
                <th className="p-3"><input type="checkbox" aria-label="Select all on this page" checked={allPicked} onChange={() => setSelected((s) => (allPicked ? s.filter((id) => !rows.some((r) => r.id === id)) : [...new Set([...s, ...rows.map((r) => r.id)])]))} /></th>
                {["Student", "Level & programme", "Location", "Profile", "Status", "Actions"].map((h) => <th key={h} className="p-3">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-b border-[#EEF0F6] last:border-0">
                  <td className="p-3"><input type="checkbox" aria-label={`Select ${fullName(s)}`} checked={selected.includes(s.id)} onChange={() => setSelected((v) => (v.includes(s.id) ? v.filter((id) => id !== s.id) : [...v, s.id]))} /></td>
                  <td className="p-3">
                    <button type="button" onClick={() => onView(s.id)} className="flex items-center gap-3 text-left">
                      <Avatar student={s} />
                      <span>
                        <span className="block font-semibold text-[#0B1035]"><Name student={s} /></span>
                        <span className="block text-[13px] text-[#5B6178]">{s.email}</span>
                      </span>
                    </button>
                  </td>
                  <td className="p-3">{s.level || "—"}<span className="block text-[13px] text-[#5B6178]">{s.programme}</span></td>
                  <td className="p-3">{[s.district, s.province].filter(Boolean).join(", ") || "—"}<span className="block text-[13px] text-[#5B6178]">Active {day(s.last_login_at)}</span></td>
                  <td className="p-3">{s.completion}%</td>
                  <td className="p-3">
                    <div className="flex flex-col items-start gap-1">
                      <StatusPill status={s.status} />
                      {s.reports.length > 0 && <Pill tone="amber">{s.reports.length} report{s.reports.length > 1 ? "s" : ""}</Pill>}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      <button type="button" className={btn} aria-label={`View ${fullName(s)}`} onClick={() => onView(s.id)}><Eye className="h-4 w-4" /></button>
                      <button type="button" className={btn} aria-label={`Send a notification to ${fullName(s)}`} onClick={() => onAction({ kind: "notification", targets: [s] })}><Bell className="h-4 w-4" /></button>
                      <button type="button" className={btn} aria-label={`Send an email to ${fullName(s)}`} onClick={() => onAction({ kind: "email", targets: [s] })}><Mail className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 text-sm text-[#5B6178]">
        <span className="mr-auto">{list.length ? `Showing ${(current - 1) * per + 1}–${(current - 1) * per + rows.length} of ${list.length}` : "No students"}</span>
        <label className="flex items-center gap-2">Rows
          <select className={`${field} !w-20`} value={per} onChange={(e) => { setPer(Number(e.target.value)); setPage(1); }}>
            {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className={btn} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <span>Page {current} of {pages}</span>
        <button type="button" className={btn} disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
      </div>
    </div>
  );
}
