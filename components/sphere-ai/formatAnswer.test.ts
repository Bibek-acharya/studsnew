import { cleanAnswer, chipLabel } from "./formatAnswer";

describe("cleanAnswer", () => {
  it("removes inline citation markers and bare site paths", () => {
    const raw =
      "Courses: +2 Science (/course-finder/8) [Course: +2 Science], BBA (/course-finder/10) [Course: BBA], and KIST [College: KIST College] (/find-college/42).";
    expect(cleanAnswer(raw)).toBe("Courses: +2 Science, BBA, and KIST.");
  });

  it("keeps ordinary brackets, parentheses and real markdown links", () => {
    const raw = "The fee is NPR 1,00,000 (approx.) [see notice]. Read [the guide](https://example.com/guide).";
    expect(cleanAnswer(raw)).toBe(raw);
  });

  it("hides a citation that is still streaming in", () => {
    expect(cleanAnswer("BBA is offered [Course: BB")).toBe("BBA is offered");
    expect(cleanAnswer("BBA is offered (/course-fin")).toBe("BBA is offered");
  });

  it("does not leave doubled spaces or a space before punctuation", () => {
    expect(cleanAnswer("BBA [Course: BBA] , and BBS [Course: BBS] .")).toBe("BBA, and BBS.");
  });

  it("returns an answer made only of citations as empty", () => {
    expect(cleanAnswer("[Course: BBA]")).toBe("");
  });
});

describe("chipLabel", () => {
  it("drops the repeated type prefix", () => {
    expect(chipLabel("Course: +2 Science")).toBe("+2 Science");
    expect(chipLabel("College: KIST College")).toBe("KIST College");
  });
  it("leaves a label without a known prefix alone", () => {
    expect(chipLabel("BBA: what it is")).toBe("BBA: what it is");
  });
});
