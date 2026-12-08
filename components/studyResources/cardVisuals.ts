import {
  BookOpen,
  Briefcase,
  FileText,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Laptop,
  Pencil,
  Scale,
  Sprout,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Faculty colour pairs and icons from the canvas (fg, tint, icon). */
const FACULTY_VISUALS: Record<
  string,
  { fg: string; bg: string; icon: LucideIcon }
> = {
  School: { fg: "#C2410C", bg: "#FFEDD5", icon: Pencil },
  Science: { fg: "#2433F5", bg: "#ECEEFF", icon: FlaskConical },
  Management: { fg: "#B45309", bg: "#FDF1E3", icon: Briefcase },
  Humanities: { fg: "#BE185D", bg: "#FCE8F1", icon: BookOpen },
  Education: { fg: "#6D28D9", bg: "#F1EAFE", icon: GraduationCap },
  Engineering: { fg: "#0369A1", bg: "#E0F2FE", icon: Wrench },
  "Medicine & Health": { fg: "#15803D", bg: "#E7F6EC", icon: HeartPulse },
  Law: { fg: "#334155", bg: "#E8ECF2", icon: Scale },
  "IT & Computing": { fg: "#0E7C66", bg: "#E3F5F0", icon: Laptop },
  "Agriculture & Forestry": { fg: "#4D7C0F", bg: "#ECFCCB", icon: Sprout },
};

const DEFAULT_VISUAL = { fg: "#2433F5", bg: "#ECEEFF", icon: FileText };

export function facultyVisual(faculty: string | undefined) {
  return (faculty && FACULTY_VISUALS[faculty]) || DEFAULT_VISUAL;
}

export const DIFFICULTY_COLOURS: Record<string, { fg: string; bg: string }> = {
  Easy: { fg: "#15803D", bg: "#E7F6EC" },
  Medium: { fg: "#B45309", bg: "#FDF1E3" },
  Hard: { fg: "#B91C1C", bg: "#FDECEC" },
};

/** "Asha R." → "AR"; an unknown uploader is the site itself. */
export function initialsOf(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "SS";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function shortDate(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}
