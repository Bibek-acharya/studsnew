"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronLeft, ChevronRight, Download, Eye, Flag, Mail, MoreVertical, Search } from "lucide-react";
import { studentAdminApi, type Student } from "@/services/studentAdminApi";
import type { Action } from "./ActionDialog";
import { applyFilters, COMPLETION, type Filters, FLAGS, fullName, isPending, lastActive, NO_FILTERS, SORT_OPTIONS, STATUS_LABEL, studentCode, toCsv } from "./filters";
import { Avatar, btn, card, day, Empty, field, Name, Pill, primary, StatusPill } from "./ui";

interface Props {
  students: Student[];
  onView: (id: number) => void;
  onAction: (a: Action) => void;
  run: (work: Promise<void>, message: string) => Promise<void>;
}

const distinct = (list: Student[], key: "level" | "programme" | "province" | "district") => [...new Set(list.map((s) => s[key]).filter(Boolean))].sort();

function download(students: Student[]) {
  const url = URL.createObjectURL(new Blob(["﻿" + toCsv(students)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "students.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6178] hover:bg-[#F6F7FB] hover:text-[#0B1035]";
const box = "h-5 w-5 cursor-pointer rounded-md border-[#CDD2E4] accent-[#0000F0]";

function RowMenu({ student: s, onView, onAction, run }: Omit<Props, "students"> & { student: Student }) {
  // Fixed position: the table scrolls sideways, which would clip an absolute menu.
  const [at, setAt] = useState<React.CSSProperties | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
    };
  }, [at]);

  const item = (label: string, onClick: () => void, tone = "text-[#2E3450]") => (
    <button type="button" role="menuitem" className={`block w-full px-4 py-2 text-left text-sm font-medium hover:bg-[#F6F7FB] ${tone}`} onClick={onClick}>{label}</button>
  );

  return (
    <>
      <button
        ref={button}
        type="button"
        className={iconBtn}
        aria-label={`More actions for ${fullName(s)}`}
        aria-haspopup="menu"
        aria-expanded={!!at}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const right = window.innerWidth - r.right;
          setAt(at ? null : r.bottom + 230 > window.innerHeight ? { bottom: window.innerHeight - r.top + 4, right } : { top: r.bottom + 4, right });
        }}
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {at && (
        <div role="menu" style={at} className="fixed z-40 w-56 rounded-xl border border-[#E4E7F2] bg-white py-1 shadow-xl">
          {item("Show & download profile", () => onView(s.id))}
          {item("Send email", () => onAction({ kind: "email", targets: [s] }))}
          {item("Send warning", () => onAction({ kind: "warn", targets: [s] }))}
          {s.status === "suspended"
            ? item("Lift suspension", () => void run(studentAdminApi.lift(s.id), "Suspension lifted"))
            : item("Suspend", () => onAction({ kind: "suspend", targets: [s] }))}
          {item("Delete account", () => onAction({ kind: "delete", targets: [s] }), "text-[#B91C1C]")}
        </div>
      )}
    </>
  );
}

/** 1 2 … 7: the ends, the current page and its neighbours; 0 marks a gap. */
function pageList(current: number, pages: number) {
  const keep = [...new Set([1, current - 1, current, current + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return keep.flatMap((n, i) => (i && n - keep[i - 1] > 1 ? [0, n] : [n]));
}

export default function StudentDirectory({ students, onView, onAction, run }: Props) {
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
        <section className={`${card} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-[#F9FAFD] text-xs font-bold uppercase tracking-wide text-[#5B6178]">
                <tr className="border-b border-[#E4E7F2]">
                  <th className="w-14 py-3 pl-5"><input type="checkbox" className={box} aria-label="Select all on this page" checked={allPicked} onChange={() => setSelected((v) => (allPicked ? v.filter((id) => !rows.some((r) => r.id === id)) : [...new Set([...v, ...rows.map((r) => r.id)])]))} /></th>
                  {["Student", "Student ID", "Level & programme", "Location", "Profile", "Status"].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}
                  <th className="px-3 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const name = fullName(s);
                  return (
                    <tr key={s.id} className="border-b border-[#EEF0F6] last:border-0">
                      <td className="py-3 pl-5"><input type="checkbox" className={box} aria-label={`Select ${name}`} checked={selected.includes(s.id)} onChange={() => setSelected((v) => (v.includes(s.id) ? v.filter((id) => id !== s.id) : [...v, s.id]))} /></td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => onView(s.id)} className="flex items-center gap-3 text-left">
                          <Avatar student={s} size={38} />
                          <span>
                            <span className="block font-semibold text-[#0B1035]"><Name student={s} /></span>
                            <span className="block text-[13px] text-[#5B6178]">{s.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[13px] text-[#2E3450]">{studentCode(s)}<span className="block text-[#8A90A6]">Joined {day(s.joined_at)}</span></td>
                      <td className="px-3 py-3">
                        <span className="block font-semibold text-[#0B1035]">{s.level || "—"}</span>
                        <span className="block max-w-[260px] truncate text-[13px] text-[#5B6178]">{[s.programme, s.institution].filter(Boolean).join(" · ")}</span>
                      </td>
                      <td className="px-3 py-3 text-[13px] text-[#2E3450]">{[s.district, s.province.replace(/ Province$/, "")].filter(Boolean).join(", ") || "—"}<span className="block text-[#8A90A6]">{lastActive(s.last_login_at)}</span></td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="h-1.5 w-[60px] overflow-hidden rounded-full bg-[#EEF0F6]">
                            <span className={`block h-full rounded-full ${s.completion >= 80 ? "bg-[#16A34A]" : s.completion >= 50 ? "bg-[#0000F0]" : "bg-[#D97706]"}`} style={{ width: `${s.completion}%` }} />
                          </span>
                          <span className="text-[13px] font-bold text-[#0B1035]">{s.completion}%</span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          {s.status === "active" && isPending(s) ? <Pill tone="amber">Pending verification</Pill> : <StatusPill status={s.status} />}
                          {s.reports.length > 0 && <span className="flex items-center gap-1 text-xs font-bold text-[#B91C1C]"><Flag aria-hidden="true" className="h-3 w-3" />{s.reports.length} report{s.reports.length > 1 ? "s" : ""}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" className={iconBtn} aria-label={`View ${name}`} onClick={() => onView(s.id)}><Eye className="h-4 w-4" /></button>
                          <button type="button" className={iconBtn} aria-label={`Send a notification to ${name}`} onClick={() => onAction({ kind: "notification", targets: [s] })}><Bell className="h-4 w-4" /></button>
                          <RowMenu student={s} onView={onView} onAction={onAction} run={run} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[#E4E7F2] px-5 py-4 text-sm text-[#5B6178]">
            <span>Showing {(current - 1) * per + 1}–{(current - 1) * per + rows.length} of {list.length} student{list.length === 1 ? "" : "s"}</span>
            <label className="mr-auto flex items-center gap-2">Rows
              <select className={`${field} !w-20`} value={per} onChange={(e) => { setPer(Number(e.target.value)); setPage(1); }}>
                {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <nav aria-label="Pagination" className="flex items-center gap-1.5">
              <button type="button" className={`${btn} !w-10 !px-0`} aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft className="h-4 w-4" /></button>
              {pageList(current, pages).map((n, i) => n
                ? <button key={n} type="button" aria-current={n === current ? "page" : undefined} className={`${n === current ? primary : btn} !w-10 !px-0`} onClick={() => setPage(n)}>{n}</button>
                : <span key={`gap-${i}`} className="px-1">…</span>)}
              <button type="button" className={`${btn} !w-10 !px-0`} aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight className="h-4 w-4" /></button>
            </nav>
          </div>
        </section>
      )}
    </div>
  );
}
