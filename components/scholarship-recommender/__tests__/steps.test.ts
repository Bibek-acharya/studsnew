import { isComplete, readProgress } from "@/components/college-recommender/steps";
import { answer, START, stepsFor, toRequest, type Answers } from "../steps";

const master: Answers = {
  ...START, level: "Master", study: "both", countries: ["Japan"], stage: "new", school: "public", work: "2", field: "it", gpa: "3.2",
  province: "Koshi", age: "u25", income: "low", groups: ["women", "dalit"], passport: "no", english: "can", gap: "g1", will: ["essay"], done: ["leader"],
};
const names = (a: Answers) => stepsFor(a).map((step) => step.name);
const summary = (a: Answers, name: string) => stepsFor(a).find((step) => step.name === name)?.summary;

describe("the questions", () => {
  it("depend on the level and the place", () => {
    expect(names({ ...START, level: "+2" })).toEqual(["Level", "Studies now", "Course", "Home", "Family", "Ready for"]);
    expect(names(master)).toEqual(["Level", "Country", "Studies now", "Course", "Home", "Family", "Going abroad", "Ready for"]);
    expect(names({ ...master, study: "nepal" })).not.toContain("Going abroad");
    expect(stepsFor(master).every((step) => isComplete(step, master))).toBe(true);
  });

  it("clear answers that no longer fit", () => {
    const nepal = answer(master, "study", "nepal");
    expect([nepal.countries, nepal.age, nepal.passport, nepal.gap, nepal.done]).toEqual([[], "", "", "", []]);
    const bachelor = answer(master, "level", "Bachelor");
    expect([bachelor.study, bachelor.stage, bachelor.field, bachelor.gpa, bachelor.province]).toEqual(["", "", "", "", "Koshi"]);
  });

  it("are summed up for the refine list", () => {
    expect(summary(master, "Country")).toBe("Nepal or Japan");
    expect(summary(master, "Home")).toBe("Koshi Province, age 21 to 24");
    expect(summary(master, "Family")).toBe("Below Rs 2 lakh a year, 2 groups");
    expect(summary(master, "Going abroad")).toBe("No passport yet, can take IELTS");
    expect(summary(master, "Ready for")).toBe("1 of 3 steps, 1 achievement");
    expect(summary({ ...master, will: [], done: [] }, "Ready for")).toBe("");
  });

  it("come back from storage at the first open question", () => {
    const saved = JSON.stringify({ answers: { ...master, income: "" }, step: 7, done: true, shortlist: [4] });
    expect(readProgress(saved, START, stepsFor)).toMatchObject({ step: 5, done: false, shortlist: [4] });
  });
});

test("the request sends the GPA as a number", () => {
  expect(toRequest(master)).toMatchObject({ level: "Master", gpa: 3.2, countries: ["Japan"] });
});
