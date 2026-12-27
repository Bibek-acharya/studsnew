import {
  DATE_RANGES,
  DIFFICULTIES,
  DURATION_BUCKETS,
  FACULTIES,
  FILE_TYPES,
  LEVELS,
  type FacetKey,
} from "@/services/catalogFacets";
import type { ApiStudyResourceType } from "./studyResourceCategories";
import { BOARDS } from "./upload/uploadConfig";

/**
 * Which facet groups each collection offers, and how each is drawn.
 *
 * The groups mirror the canvas: every collection narrows by level, faculty,
 * subject and board, then by what is particular to it (exam type for past
 * papers, difficulty and duration for model papers, academic year for
 * syllabi). Ratings are not offered, because nothing records them yet.
 */

/** check = a column of checkboxes, pill = wrapped toggle chips, search = a
 *  checkbox list with its own search box (subjects run long). */
export type FacetUi = "check" | "pill" | "search";

export interface FacetGroupSpec {
  key: FacetKey;
  label: string;
  ui: FacetUi;
  /** Fixed vocabulary shown in full even when a value has no items yet. */
  fixed?: readonly string[];
  /** Fixed options with display labels, for buckets whose value is a slug. */
  labelled?: ReadonlyArray<{ value: string; label: string }>;
  /** Long lists scroll inside the card instead of stretching it. */
  scroll?: boolean;
}

const LEVEL: FacetGroupSpec = { key: "level", label: "Level / Class", ui: "check", fixed: LEVELS };
const FACULTY: FacetGroupSpec = { key: "faculty", label: "Faculty", ui: "check", fixed: FACULTIES, scroll: true };
const SUBJECT: FacetGroupSpec = { key: "subject", label: "Subject", ui: "search" };
const BOARD: FacetGroupSpec = { key: "board", label: "Board / University", ui: "pill" };
const LANGUAGE: FacetGroupSpec = { key: "language", label: "Language", ui: "pill" };

const COMMON = [LEVEL, FACULTY, SUBJECT, BOARD];

export function facetGroupsFor(
  type: ApiStudyResourceType | undefined,
): FacetGroupSpec[] {
  switch (type) {
    case "study-notes":
      return [
        { ...LEVEL, ui: "search" },
        FACULTY,
        SUBJECT,
        { ...BOARD, ui: "search", fixed: BOARDS },
        { key: "ftype", label: "File type", ui: "check", fixed: FILE_TYPES },
      ];
    case "past-questions":
      return [
        ...COMMON,
        { key: "exam_type", label: "Exam type", ui: "check" },
      ];
    case "model-questions":
      return [
        ...COMMON,
        { key: "difficulty", label: "Difficulty", ui: "pill", fixed: DIFFICULTIES },
      ];
    case "video-lectures":
      return [
        ...COMMON,
        { key: "duration", label: "Length", ui: "pill", labelled: DURATION_BUCKETS },
      ];
    case "syllabus":
      return [...COMMON, { key: "academic_year", label: "Academic year", ui: "pill" }];
    default:
      // The mixed catalogue, and anything without its own vocabulary.
      return [...COMMON, LANGUAGE];
  }
}

/** Mock tests narrow by the shared groups plus test type, difficulty, length. */
export const MOCK_TEST_FACET_GROUPS: FacetGroupSpec[] = [
  LEVEL,
  FACULTY,
  SUBJECT,
  BOARD,
  { key: "test_type", label: "Test type", ui: "check" },
  { key: "difficulty", label: "Difficulty", ui: "pill", fixed: DIFFICULTIES },
  { key: "duration", label: "Duration", ui: "pill", labelled: DURATION_BUCKETS },
];

export interface SortSpec {
  value: string;
  label: string;
}

/** The sorts that mean something for a collection; the first is the default. */
export function sortOptionsFor(
  type: ApiStudyResourceType | undefined,
): SortSpec[] {
  switch (type) {
    case "study-notes":
      return [
        { value: "popular", label: "Most popular" },
        { value: "newest", label: "Newest" },
        { value: "rating", label: "Highest rated" },
        { value: "pages", label: "Most pages" },
      ];
    case "past-questions":
      return [
        { value: "newest", label: "Newest" },
        { value: "popular", label: "Most popular" },
        { value: "rating", label: "Highest rated" },
        { value: "exam_year", label: "Exam year" },
      ];
    case "model-questions":
      return [
        { value: "popular", label: "Most popular" },
        { value: "newest", label: "Newest" },
        { value: "rating", label: "Highest rated" },
        { value: "shortest", label: "Shortest first" },
      ];
    case "video-lectures":
      return [
        { value: "popular", label: "Most popular" },
        { value: "newest", label: "Newest" },
        { value: "rating", label: "Highest rated" },
        { value: "shortest", label: "Shortest first" },
      ];
    case "syllabus":
      return [
        { value: "subject", label: "Subject A–Z" },
        { value: "updated", label: "Recently updated" },
      ];
    default:
      return [
        { value: "newest", label: "Newest" },
        { value: "popular", label: "Most popular" },
        { value: "rating", label: "Highest rated" },
      ];
  }
}

/** Whether a collection offers the "uploaded within" filter (all of them do). */
export const DATE_CHOICES = DATE_RANGES;
