import type { StudentApplication } from "@/services/myApplicationsApi";

export const STEPS = ["Submitted", "Under review", "Entrance / interview", "Decision"];

export const FILTERS = ["All statuses", "Submitted", "Under review", "Entrance / interview", "Accepted", "Rejected", "Withdrawn"] as const;
export type StatusFilter = (typeof FILTERS)[number];

type Label = Exclude<StatusFilter, "All statuses">;

export function statusLabel(status: string): Label {
  switch (status.toLowerCase()) {
    case "under_review":
    case "reviewing":
      return "Under review";
    case "shortlisted":
    case "interview":
    case "waitlisted":
      return "Entrance / interview";
    case "approved":
    case "accepted":
      return "Accepted";
    case "rejected":
      return "Rejected";
    case "withdrawn":
      return "Withdrawn";
    default:
      return "Submitted";
  }
}

export const STATUS_STYLES: Record<Label, string> = {
  Submitted: "bg-[#EEF3FF] text-[#2563EB]",
  "Under review": "bg-[#FEF3C7] text-[#B45309]",
  "Entrance / interview": "bg-[#F4ECFE] text-[#9333EA]",
  Accepted: "bg-[#E7F6EC] text-[#15803D]",
  Rejected: "bg-[#FDECEC] text-[#B91C1C]",
  Withdrawn: "bg-[#F1F2F6] text-[#5B6178]",
};

export function stats(apps: StudentApplication[]) {
  const labels = apps.map((a) => statusLabel(a.status));
  const count = (...wanted: Label[]) => labels.filter((l) => wanted.includes(l)).length;
  return [
    ["Total", apps.length],
    ["In progress", count("Submitted", "Under review", "Entrance / interview")],
    ["Accepted", count("Accepted")],
    ["Closed", count("Rejected", "Withdrawn")],
  ] as const;
}

export function appliedOn(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? "" : `Applied ${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
}
