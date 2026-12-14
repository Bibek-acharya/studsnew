import { DIFFICULTIES, FACULTIES, LEVELS } from "@/services/catalogFacets";
import type { StudyResource } from "@/services/studyResourcesApi";

export { DIFFICULTIES, FACULTIES, LEVELS };

/** The collections a student can contribute to. Mock tests are authored in admin. */
export type UploadKind =
  | "study-notes"
  | "past-questions"
  | "model-questions"
  | "syllabus"
  | "video-lectures";

export interface UploadKindConfig {
  heading: string;
  button: string;
  sub: string;
  noun: string;
  descLabel: string;
  descPlaceholder: string;
  doneTitle: string;
  pageLabel: string;
  accept: string;
  extensions: string[];
  fileNote: string;
  maxBytes: number;
  maxLabel: string;
}

const DOC_EXT = ["pdf", "doc", "docx", "ppt", "pptx"];
const DOC_MAX = { maxBytes: 20 * 1024 * 1024, maxLabel: "20 MB" };

export const UPLOAD_KINDS: Record<UploadKind, UploadKindConfig> = {
  "study-notes": {
    heading: "Upload your notes",
    button: "Upload your notes",
    sub: "Share your notes with learners everywhere.",
    noun: "notes",
    descLabel: "What do these notes cover?",
    descPlaceholder: "Chapters, topics or exam these notes are for",
    doneTitle: "Your notes were submitted",
    pageLabel: "Study Notes",
    accept: ".pdf,.doc,.docx,.ppt,.pptx",
    extensions: DOC_EXT,
    fileNote: "PDF, DOC or PPT · up to 20 MB",
    ...DOC_MAX,
  },
  "past-questions": {
    heading: "Upload a past paper",
    button: "Upload a past paper",
    sub: "Help others prepare with questions from real exams.",
    noun: "past paper",
    descLabel: "Anything students should know?",
    descPlaceholder:
      "Which paper or sitting this is, and if solutions are included",
    doneTitle: "Your past paper was submitted",
    pageLabel: "Past Questions",
    accept: ".pdf,.doc,.docx,.ppt,.pptx",
    extensions: DOC_EXT,
    fileNote: "PDF, DOC or PPT · up to 20 MB",
    ...DOC_MAX,
  },
  "model-questions": {
    heading: "Upload a model paper",
    button: "Upload a model paper",
    sub: "Share a practice paper written to the exam pattern.",
    noun: "model paper",
    descLabel: "What does this paper cover?",
    descPlaceholder:
      "Units covered, marking scheme, whether answers are included",
    doneTitle: "Your model paper was submitted",
    pageLabel: "Model Questions",
    accept: ".pdf,.doc,.docx,.ppt,.pptx",
    extensions: DOC_EXT,
    fileNote: "PDF, DOC or PPT · up to 20 MB",
    ...DOC_MAX,
  },
  syllabus: {
    heading: "Upload a syllabus",
    button: "Upload a syllabus",
    sub: "Add an official course syllabus for other students.",
    noun: "syllabus",
    descLabel: "Which course is it for?",
    descPlaceholder: "Programme, semester or grade, and the issuing board",
    doneTitle: "Your syllabus was submitted",
    pageLabel: "Syllabus",
    accept: ".pdf,.doc,.docx,.ppt,.pptx",
    extensions: DOC_EXT,
    fileNote: "PDF, DOC or PPT · up to 20 MB",
    ...DOC_MAX,
  },
  "video-lectures": {
    heading: "Upload a video lecture",
    button: "Upload a video lecture",
    sub: "Teach a topic once and help every student who needs it.",
    noun: "video lecture",
    descLabel: "What does this lecture teach?",
    descPlaceholder: "Topics covered, and what students should know first",
    doneTitle: "Your video lecture was submitted",
    pageLabel: "Video Lectures",
    accept: ".mp4,.m4v,.mov,.mkv,.avi,.webm,video/*",
    extensions: ["mp4", "m4v", "mov", "mkv", "avi", "webm"],
    fileNote: "MP4, MOV, MKV, AVI or WebM · up to 200 MB",
    maxBytes: 200 * 1024 * 1024,
    maxLabel: "200 MB",
  },
};

/** Boards and universities offered in the upload form. */
export const BOARDS = ["NEB", "TU", "KU", "PU", "PoU", "AFU", "MWU", "FWU"];

/** The last twenty exam years, newest first. */
export function examYears(now = new Date().getFullYear()): string[] {
  return Array.from({ length: 20 }, (_, i) => String(now - i));
}

/** Keep an existing value selectable when it is not in the standard list. */
export function withCurrent(options: string[], current: string): string[] {
  return current && !options.includes(current) ? [current, ...options] : options;
}

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export function isUploadKind(type: string | undefined): type is UploadKind {
  return Boolean(type && type in UPLOAD_KINDS);
}

/** The details form, all strings so the inputs stay controlled. */
export interface UploadDetails {
  title: string;
  level: string;
  faculty: string;
  subject: string;
  board: string;
  language: string;
  /** Exam year for past papers. */
  year: string;
  examType: string;
  difficulty: string;
  examMinutes: string;
  academicYear: string;
  pages: string;
  description: string;
}

export const EMPTY_DETAILS: UploadDetails = {
  title: "",
  level: "",
  faculty: "",
  subject: "",
  board: "",
  language: "English",
  year: "",
  examType: "",
  difficulty: "",
  examMinutes: "",
  academicYear: "",
  pages: "",
  description: "",
};

export function detailsOf(resource: StudyResource): UploadDetails {
  return {
    title: resource.title ?? "",
    level: resource.level ?? "",
    faculty: resource.faculty ?? "",
    subject: resource.subject ?? "",
    board: resource.board ?? "",
    language: resource.language ?? "",
    year: resource.year ?? "",
    examType: resource.exam_type ?? "",
    difficulty: resource.difficulty ?? "",
    examMinutes: resource.exam_minutes ? String(resource.exam_minutes) : "",
    academicYear: resource.academic_year ?? "",
    pages: resource.pages ? String(resource.pages) : "",
    description: resource.description ?? "",
  };
}

/** Required-field errors for the details step; empty means valid. */
export function detailErrors(
  kind: UploadKind,
  d: UploadDetails,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (d.title.trim().length < 5) errors.title = "Use at least 5 characters.";
  if (!d.level) errors.level = "Choose a level.";
  if (!d.faculty) errors.faculty = "Choose a faculty.";
  if (d.subject.trim().length < 2) errors.subject = "Enter the subject.";
  if (!d.board.trim()) errors.board = "Choose a board or university.";
  if (kind === "past-questions") {
    if (!/^\d{4}$/.test(d.year.trim()))
      errors.year = "Choose the exam year.";
    if (!d.examType.trim()) errors.examType = "Enter the exam type.";
  }
  if (kind === "model-questions") {
    if (!(Number(d.examMinutes) > 0))
      errors.examMinutes = "Enter the time in minutes.";
    if (!d.difficulty) errors.difficulty = "Choose a difficulty.";
  }
  if (kind === "syllabus" && !d.academicYear.trim()) {
    errors.academicYear = "Enter the academic year.";
  }
  return errors;
}

/** The same normalisation the backend uses to tell collections apart. */
export function sameType(
  a: string | undefined,
  b: string | undefined,
): boolean {
  const norm = (v?: string) =>
    (v ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  return norm(a) === norm(b);
}
