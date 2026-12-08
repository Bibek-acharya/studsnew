import { EMPTY_DETAILS, detailErrors, sameType } from "./uploadConfig";

const base = {
  ...EMPTY_DETAILS,
  title: "Physics notes",
  level: "Grade 12",
  faculty: "Science",
  subject: "Physics",
  board: "NEB",
};

describe("upload details validation", () => {
  test("notes need the common fields only", () => {
    expect(detailErrors("study-notes", base)).toEqual({});
    expect(
      Object.keys(detailErrors("study-notes", EMPTY_DETAILS)).sort(),
    ).toEqual(["board", "faculty", "level", "subject", "title"]);
  });
  test("each collection adds its own required fields", () => {
    expect(Object.keys(detailErrors("past-questions", base)).sort()).toEqual([
      "examType",
      "year",
    ]);
    expect(Object.keys(detailErrors("model-questions", base)).sort()).toEqual([
      "difficulty",
      "examMinutes",
    ]);
    expect(Object.keys(detailErrors("syllabus", base))).toEqual([
      "academicYear",
    ]);
  });
  test("a past paper year must be four digits", () => {
    expect(
      detailErrors("past-questions", { ...base, examType: "Final", year: "25" })
        .year,
    ).toBeTruthy();
    expect(
      detailErrors("past-questions", {
        ...base,
        examType: "Final",
        year: "2025",
      }),
    ).toEqual({});
  });
  test("collection names compare across spellings", () => {
    expect(sameType("Study Notes", "study-notes")).toBe(true);
    expect(sameType("Past Questions", "study-notes")).toBe(false);
  });
});
