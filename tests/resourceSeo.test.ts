import {
  isoDuration,
  resourceIdFromSegment,
  resourcePath,
  resourceSegment,
  slugify,
} from "../components/studyResources/resourceSeo";

describe("study resource URLs", () => {
  it("slugifies titles to short ASCII", () => {
    expect(slugify("BCA 1st Semester — Mathematics!")).toBe("bca-1st-semester-mathematics");
    expect(slugify("   ")).toBe("");
    expect(slugify("x".repeat(100)).length).toBeLessThanOrEqual(60);
  });

  it("builds and parses the id-slug segment", () => {
    const seg = resourceSegment({ id: 42, title: "Physics Notes" });
    expect(seg).toBe("42-physics-notes");
    expect(resourceIdFromSegment(seg)).toBe(42);
    expect(resourceIdFromSegment("42")).toBe(42);
    expect(resourceIdFromSegment("physics-42")).toBeNull();
    expect(resourceIdFromSegment("0-x")).toBeNull();
  });

  it("puts a resource under its own collection", () => {
    expect(
      resourcePath({ id: 7, title: "Model Paper", resource_type: "model-questions" }),
    ).toBe("/study-resources/model-questions/7-model-paper");
    expect(resourcePath({ id: 7, title: "x", resource_type: "bogus" })).toBeNull();
  });

  it("formats ISO durations", () => {
    expect(isoDuration(3725)).toBe("PT1H2M5S");
    expect(isoDuration(90)).toBe("PT1M30S");
    expect(isoDuration(45)).toBe("PT45S");
    expect(isoDuration(0)).toBeUndefined();
  });
});
