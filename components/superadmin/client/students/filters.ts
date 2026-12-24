import type { Student } from "@/services/studentAdminApi";

export const fullName = (s: Pick<Student, "first_name" | "last_name">) => `${s.first_name} ${s.last_name}`.trim();

export const studentCode = (s: Pick<Student, "id" | "joined_at">) => `STU-${s.joined_at.slice(0, 4)}-${String(s.id).padStart(4, "0")}`;

export function lastActive(v: string | null, now = Date.now()): string {
  if (!v) return "No sign-in recorded";
  const days = Math.max(0, Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(v).setHours(0, 0, 0, 0)) / 864e5));
  return `Active ${days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`}`;
}

export const isPending = (s: Student) => Object.values(s.docs).some((d) => d?.status === "pending");

export const STATUS_LABEL: Record<string, string> = { active: "Active", suspended: "Suspended", inactive: "Inactive", deactivated: "Deactivated" };

export interface Filters { q: string; level: string; programme: string; province: string; district: string; completion: string; status: string; flag: string; sort: string }

export const NO_FILTERS: Filters = { q: "", level: "", programme: "", province: "", district: "", completion: "", status: "", flag: "", sort: "Newest" };

export const COMPLETION: Record<string, (c: number) => boolean> = {
  "Complete (100%)": (c) => c >= 100,
  "80–99%": (c) => c >= 80 && c < 100,
  "50–79%": (c) => c >= 50 && c < 80,
  "Below 50%": (c) => c < 50,
};

export const FLAGS: Record<string, (s: Student) => boolean> = {
  "Has open reports": (s) => s.reports.length > 0,
  "Has warnings": (s) => s.warnings > 0,
  "No reports or warnings": (s) => !s.reports.length && !s.warnings,
  "Waiting for verification": isPending,
  Verified: (s) => s.verified,
};

const SORTS: Record<string, (a: Student, b: Student) => number> = {
  Newest: (a, b) => b.joined_at.localeCompare(a.joined_at),
  Oldest: (a, b) => a.joined_at.localeCompare(b.joined_at),
  "Name A–Z": (a, b) => fullName(a).localeCompare(fullName(b)),
  "Name Z–A": (a, b) => fullName(b).localeCompare(fullName(a)),
  "Recently active": (a, b) => (b.last_login_at ?? "").localeCompare(a.last_login_at ?? ""),
  "Profile completion": (a, b) => b.completion - a.completion,
};

export const SORT_OPTIONS = Object.keys(SORTS);

export function applyFilters(students: Student[], f: Filters): Student[] {
  const q = f.q.trim().toLowerCase();
  return students
    .filter(
      (s) =>
        (!q || `${fullName(s)} ${s.email} ${s.phone} ${studentCode(s)} ${s.institution}`.toLowerCase().includes(q)) &&
        (!f.level || s.level === f.level) &&
        (!f.programme || s.programme === f.programme) &&
        (!f.province || s.province === f.province) &&
        (!f.district || s.district === f.district) &&
        (!f.status || s.status === f.status) &&
        (!f.completion || COMPLETION[f.completion](s.completion)) &&
        (!f.flag || FLAGS[f.flag](s)),
    )
    .sort(SORTS[f.sort] ?? SORTS.Newest);
}

// A leading = + - @ would be run as a formula by a spreadsheet.
const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;

export function toCsv(students: Student[]): string {
  const head = ["ID", "Name", "Email", "Phone", "Level", "Programme", "Institution", "Province", "District", "Profile %", "Status", "Verified", "Joined"];
  const rows = students.map((s) => [s.id, fullName(s), s.email, s.phone, s.level, s.programme, s.institution, s.province, s.district, s.completion, s.status, s.verified ? "Yes" : "No", s.joined_at.slice(0, 10)]);
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
