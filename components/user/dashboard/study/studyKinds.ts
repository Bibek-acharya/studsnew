import type { UploadKind } from "@/components/studyResources/upload/uploadConfig";

export type StudyKind = UploadKind;

export interface StudyKindConfig {
  kind: StudyKind;
  /** Sidebar label and page title. */
  label: string;
  /** Plural noun used in sentences: "bookmarked notes". */
  noun: string;
  /** Singular for counts and buttons. */
  description: string;
  /** Dashboard route. */
  route: string;
  /** Public browse page. */
  browseHref: string;
}

export const STUDY_KINDS: Record<StudyKind, StudyKindConfig> = {
  "study-notes": {
    kind: "study-notes",
    label: "Study Notes",
    noun: "notes",
    description: "Your bookmarked and uploaded notes, plus picks for your class.",
    route: "/user/dashboard/study-notes",
    browseHref: "/study-resources/study-notes",
  },
  "past-questions": {
    kind: "past-questions",
    label: "Past Questions",
    noun: "past papers",
    description: "Your bookmarked and uploaded past papers, plus picks for your class.",
    route: "/user/dashboard/past-questions",
    browseHref: "/study-resources/past-questions",
  },
  "model-questions": {
    kind: "model-questions",
    label: "Model Questions",
    noun: "model papers",
    description: "Your bookmarked and uploaded model papers, plus picks for your class.",
    route: "/user/dashboard/model-questions",
    browseHref: "/study-resources/model-questions",
  },
  syllabus: {
    kind: "syllabus",
    label: "Syllabus",
    noun: "syllabi",
    description: "Your bookmarked and uploaded syllabi, plus picks for your class.",
    route: "/user/dashboard/syllabus",
    browseHref: "/study-resources/syllabus",
  },
  "video-lectures": {
    kind: "video-lectures",
    label: "Video Lectures",
    noun: "video lectures",
    description: "Your bookmarked and uploaded video lectures, plus picks for your class.",
    route: "/user/dashboard/video-lectures",
    browseHref: "/study-resources/video-lectures",
  },
};

export const MOCK_TESTS_ROUTE = "/user/dashboard/mock-tests";

/** The sidebar group, in order. */
export const STUDY_NAV: { id: string; label: string; href: string }[] = [
  ...Object.values(STUDY_KINDS).map((k) => ({ id: k.kind, label: k.label, href: k.route })),
  { id: "mock-tests", label: "Mock Tests", href: MOCK_TESTS_ROUTE },
];

/** Does a stored resource_type belong to this page? Tolerates legacy spellings. */
export function matchesKind(resourceType: string | undefined, kind: StudyKind): boolean {
  const t = (resourceType ?? "").toLowerCase().replace(/[^a-z]+/g, "-");
  return t === kind || t === `${kind}s`;
}
