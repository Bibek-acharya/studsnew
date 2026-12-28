import { answer, canSkip, closedField, fromProfile, isComplete, readProgress, START, stepsFor, toRequest, whyClosed, type Answers } from "../steps";

const parseProgress = (raw: string | null) => readProgress(raw, START, stepsFor);
const plusTwo: Answers = {
  ...START, level: "+2", before: "yes", goal: "eng", field: "sci", gpa: "3.2", aid: "no", province: "Bagmati", stay: "home",
  shift: "any", type: "any", care: ["teach"],
};
const names = (a: Answers) => stepsFor(a).map((step) => step.name);
const ids = (a: Answers, name: string) => stepsFor(a).find((step) => step.name === name)!.questions.map((q) => q.id);

describe("the questions", () => {
  it("depend on the earlier answers", () => {
    expect(names(plusTwo)).toHaveLength(10);
    expect(names({ ...plusTwo, field: "any" })).toContain("Interest");
    expect(ids(plusTwo, "Goal")).toEqual(["goal"]);
    expect(ids({ ...plusTwo, level: "Bachelor" }, "Goal")).toEqual(["goal", "work"]);
    expect(ids(plusTwo, "Stay")).toEqual(["stay"]);
    expect(ids({ ...plusTwo, district: "Lalitpur" }, "Stay")).toEqual(["stay", "trip"]);
    expect(ids(plusTwo, "College type")).not.toContain("university");
  });

  it("clears answers that no longer fit", () => {
    const moved = answer({ ...plusTwo, district: "Lalitpur", trip: "30" }, "province", "Koshi");
    expect([moved.district, moved.trip]).toEqual(["", ""]);
    const bachelor = answer(plusTwo, "level", "Bachelor");
    expect([bachelor.before, bachelor.field, bachelor.gpa, bachelor.province]).toEqual(["", "", "", "Bagmati"]);
    expect(answer(plusTwo, "level", "+2")).toBe(plusTwo);
  });

  it("let a student go on only with every needed answer", () => {
    const course = stepsFor(plusTwo)[3];
    expect(isComplete(course, plusTwo)).toBe(true);
    for (const gpa of ["", "0", "4.5", "."]) expect(isComplete(course, { ...plusTwo, gpa })).toBe(false);
    const campus = stepsFor(plusTwo).at(-1)!;
    expect([isComplete(campus, plusTwo), canSkip(campus, plusTwo)]).toEqual([true, true]);
    expect(canSkip(campus, { ...plusTwo, must: ["wifi"] })).toBe(false);
  });
});

it("explains which rule closes a course", () => {
  expect(whyClosed(plusTwo)).toBe("");
  expect(whyClosed({ ...plusTwo, before: "no" })).toBe("+2 Science needs C+ in Maths and Science.");
  expect(whyClosed({ ...plusTwo, gpa: "1.5" })).toMatch(/1\.6/);
  expect(closedField({ ...START, level: "Bachelor", before: "mgm" }, "eng")?.note).toBe("Needs +2 Science with Maths");
  expect(closedField({ ...START, level: "Bachelor", before: "alt" }, "eng")).toBeNull();
});

it("sends rupees and numbers", () => {
  expect(toRequest(plusTwo)).toMatchObject({ level: "+2", gpa: 3.2, budget: 150000 });
});

describe("saved progress", () => {
  const saved = (progress: object) => parseProgress(JSON.stringify(progress));

  it("continues where the student stopped", () => {
    expect(saved({ answers: plusTwo, step: 5, done: true, shortlist: [4, -2, "x"] })).toEqual({
      answers: plusTwo, step: 5, done: true, shortlist: [4, -2],
    });
  });

  it("never opens past an unanswered question, and drops broken data", () => {
    expect(saved({ answers: { ...plusTwo, goal: "" }, step: 9, done: true })).toMatchObject({ step: 2, done: false });
    for (const raw of [null, "", "{bad", "null", '{"answers":{"care":"teach"}}', '{"answers":{"level":"PhD"}}']) {
      expect(parseProgress(raw)).toBeNull();
    }
  });
});

it("starts from the highest level in the profile", () => {
  const entries = [{ level: "+2", stream: "Science", grade: "3.4" }, { level: "SEE", grade: "3.8" }];
  expect(fromProfile(entries, ["Engineering"])).toEqual({ level: "Bachelor", gpa: "3.4", field: "eng" });
  expect(fromProfile([{ level: "Grade 10 (SEE)", grade: "85%" }], null)).toEqual({ level: "+2" });
  expect(fromProfile([], ["Law"])).toEqual({});
});
