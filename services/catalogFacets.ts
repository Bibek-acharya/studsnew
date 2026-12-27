/**
 * The catalogue facets shared by the study-resource and mock-test lists: the
 * vocabulary the backend validates against, the selection shape the pages hold,
 * and the one place a selection becomes query parameters.
 *
 * Level, faculty and difficulty are closed sets (the backend rejects anything
 * else); the rest are free labels whose real values come from the facet
 * endpoints.
 */

export const LEVELS = [
  "Grade 10 (SEE)",
  "Grade 11",
  "Grade 12",
  "Bachelor",
  "Master",
  "PhD",
] as const;

export const FACULTIES = [
  "School",
  "Science",
  "Management",
  "Humanities",
  "Education",
  "Engineering",
  "Medicine & Health",
  "Law",
  "IT & Computing",
  "Agriculture & Forestry",
] as const;

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

/** Every facet a list can be narrowed by, named as the API names it. */
export type FacetKey =
  | "level"
  | "faculty"
  | "subject"
  | "board"
  | "language"
  | "exam_type"
  | "difficulty"
  | "academic_year"
  | "test_type"
  | "year"
  | "ftype"
  | "duration";

/** What the student has ticked: OR within a key, AND across keys. */
export type FacetSelection = Partial<Record<FacetKey, string[]>>;

/** One selectable value and how many published items carry it. */
export interface FacetOption {
  value: string;
  count: number;
}

export type FacetOptions = Partial<Record<FacetKey, FacetOption[]>>;

/** "Uploaded within" choices; the API names are the values. */
export const DATE_RANGES = [
  { value: "", label: "Any time" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
  { value: "3months", label: "Past 3 months" },
  { value: "year", label: "Past year" },
] as const;

/** Video lecture lengths. */
export const VIDEO_DURATION_BUCKETS = [
  { value: "under-15", label: "Under 15 min" },
  { value: "15-45", label: "15–45 min" },
  { value: "over-45", label: "Over 45 min" },
] as const;

/** Duration buckets for model papers and mock tests. */
export const DURATION_BUCKETS = [
  { value: "under-60", label: "Under 60 min" },
  { value: "60-90", label: "60–90 min" },
  { value: "over-90", label: "Over 90 min" },
] as const;

/** File types a note can be filtered by. */
export const FILE_TYPES = ["PDF", "DOC", "PPT"] as const;

/** Appends a selection to a query: one comma-joined parameter per facet. */
export function appendFacetParams(
  search: URLSearchParams,
  selection: FacetSelection | undefined,
): void {
  if (!selection) return;
  (Object.keys(selection) as FacetKey[]).forEach((key) => {
    const values = (selection[key] ?? []).filter(Boolean);
    if (values.length > 0) search.set(key, values.join(","));
  });
}

/** True when anything is ticked. */
export function hasFacetSelection(selection: FacetSelection): boolean {
  return Object.values(selection).some((values) => (values?.length ?? 0) > 0);
}

/** How many values are ticked across every facet, for the Filters badge. */
export function countFacetSelection(selection: FacetSelection): number {
  return Object.values(selection).reduce(
    (sum, values) => sum + (values?.length ?? 0),
    0,
  );
}

/** Reads the `facets` object of a facet endpoint defensively. */
export function parseFacetOptions(raw: unknown): FacetOptions {
  const source = ((raw ?? {}) as { facets?: unknown }).facets ?? raw;
  if (!source || typeof source !== "object") return {};
  const out: FacetOptions = {};
  Object.entries(source as Record<string, unknown>).forEach(([key, list]) => {
    if (!Array.isArray(list)) return;
    out[key as FacetKey] = list
      .map((entry) => {
        const item = (entry ?? {}) as Record<string, unknown>;
        return {
          value: String(item.value ?? "").trim(),
          count: Number(item.count ?? 0),
        };
      })
      .filter((option) => option.value.length > 0);
  });
  return out;
}
