// The model cites sources inline as "[Course: BBA]" and sometimes writes the
// page path next to them. The sources already show as link chips under the
// answer, so the text reads better without either.
const TYPES = "College|Course|Scholarship|Exam|News|Event|Blog|Page|Institution|University|Entrance";
const CITATION = new RegExp(`\\s*\\[(?:${TYPES}):[^\\]]*\\]`, "g");
const SITE_PATH = /\s*\(\/(?:course-finder|find-college|scholarships?|exams?|news|events?|blogs?)[^)\s]*\)/g;
// A path that the stream has started but not finished.
const OPEN_PATH = /\s*\(\/[^)\s]*$/;
// A citation the stream has started but not finished.
const OPEN_CITATION = new RegExp(`\\s*\\[(?:${TYPES})[^\\]]*$`);
const CHIP_PREFIX = new RegExp(`^(?:${TYPES}):\\s+`);

export function cleanAnswer(text: string): string {
  return text
    .replace(CITATION, "")
    .replace(SITE_PATH, "")
    .replace(OPEN_PATH, "")
    .replace(OPEN_CITATION, "")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function chipLabel(label: string): string {
  return label.replace(CHIP_PREFIX, "");
}
