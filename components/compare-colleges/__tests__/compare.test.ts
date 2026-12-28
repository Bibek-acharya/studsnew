import { apiService, type College } from "@/services/api";
import { commonPrograms, levelOf, loadPopularComparisons, parseFee, searchColleges, toCompareCollege, toPrograms } from "../compareData";
import { buildSections, type Cell } from "../compareTables";

const college = (id: number, extra: Partial<College> = {}, profile: Record<string, unknown> | null = null) =>
  toCompareCollege({ id, name: `College ${id}`, ...extra }, profile);
const names = (...sources: unknown[]) => toPrograms(...sources).map((p) => p.name);

describe("toPrograms", () => {
  it("reads names from strings, objects and JSON, without repeats", () => {
    expect(names(["BSc CSIT", "BBA"])).toEqual(["BSc CSIT", "BBA"]);
    expect(names([{ courseName: "BSc CSIT" }, { title: "BBA" }, { name: "BIT" }])).toEqual(["BSc CSIT", "BBA", "BIT"]);
    expect(names(JSON.stringify([{ name: "BBM" }, { name: "B.B.M" }]))).toEqual(["BBM"]);
  });

  it("falls through empty and broken sources", () => {
    expect(names(null, undefined, "", "{bad json", [], ["BBA"])).toEqual(["BBA"]);
    expect(names(null, [])).toEqual([]);
  });
});

test("levelOf uses the level, then the name", () => {
  expect(levelOf("+2", "Science")).toBe("+2");
  expect(levelOf("", "A Level - Science")).toBe("A Level");
  expect(levelOf("", "PCL Nursing")).toBe("Diploma");
  expect(levelOf("Undergraduate", "Law")).toBe("Bachelor");
  expect(["BBA", "B.Sc CSIT", "BE Civil", "MBBS", "LLB"].map((n) => levelOf("", n))).toEqual(Array(5).fill("Bachelor"));
  expect(["MBA", "M.Sc Physics", "Master of Arts"].map((n) => levelOf("", n))).toEqual(Array(3).fill("Master"));
  expect(["Business basics", "Music"].map((n) => levelOf("", n))).toEqual(["Other", "Other"]);
});

test("parseFee only accepts one plain total", () => {
  expect(parseFee("NPR 2,80,000")).toBe(280000);
  expect(parseFee("Rs 7.5 lakh")).toBe(750000);
  for (const fee of ["", "Contact college", "Rs 2,500 per month", "2-3 lakh", "0"]) expect(parseFee(fee)).toBeNull();
});

test("the profile adds fees, dates and facility details", () => {
  const c = college(
    1,
    { courses: ["BBA"], amenities: ["Library"], affiliation: "University IDs: [1]" },
    {
      courses_data: [{ courseName: "BBA", fees: "750000", seats: "66" }],
      facilities_data: [{ heading: "Library", desc: "14,000 books" }],
      admission_page_data: { programs_data: [{ title: "BBA", deadline: "2027-01-15" }] },
    },
  );
  expect(c.programs[0]).toMatchObject({ fee: "Rs 7,50,000", seats: 66, level: "Bachelor", deadline: "15 Jan 2027" });
  expect(c.facilities).toEqual([{ name: "Library", detail: "14,000 books" }]);
  expect(c.affiliation).toBe("");
});

test("commonPrograms never claims a difference it cannot know", () => {
  const programs = toPrograms(["BBA", "BIT", "BCA"]);
  expect(commonPrograms(programs, programs)).toBe("Both offer BBA, BIT and 1 more");
  expect(commonPrograms(programs, toPrograms(["MBA"]))).toMatch(/^Different programs/);
  expect(commonPrograms(programs, [])).toBe("See them side by side");
});

test("an institution without a college never shares an ID with one", async () => {
  jest.spyOn(apiService, "getColleges").mockResolvedValue({ data: { colleges: [{ id: 2, name: "College" }] } } as never);
  jest.spyOn(apiService, "getPublicInstitutions").mockResolvedValue({
    data: { institutions: [{ id: 2, college_id: 0, institution_name: "Account" }, { id: 8, college_id: 3, institution_name: "Linked" }] },
  } as never);
  expect((await searchColleges("", "")).map((c) => c.id)).toEqual([-2, 3, 2]);
  expect(toCompareCollege({ id: 0, institution_id: 2, name: "Account" }, null).id).toBe(-2);

  jest.spyOn(apiService, "getPopularComparisons").mockResolvedValue({
    data: [{ college1_id: 2, college2_id: 5 }, { college1_id: -2, college2_id: 5 }],
  } as never);
  jest.spyOn(apiService, "compareColleges").mockResolvedValue({
    data: { college1: { id: 0, institution_id: 2, name: "Account" }, college2: { id: 5, name: "Five" } },
  } as never);
  expect((await loadPopularComparisons()).map(({ pair }) => pair.map((c) => c.id))).toEqual([[-2, 5]]);
});

describe("buildSections", () => {
  const a = college(1, {
    type: "Private",
    courses: [{ name: "+2 Science", level: "+2", fees: "NPR 3,00,000" }, { name: "BBA", fees: "Rs 2,500 per month" }],
    amenities: ["Central Library", "Swimming pool"],
    college_reviews: [
      { rating: 4, ratings: { "Value for Money": 4 } },
      { rating: 5, ratings: { "Value for Money": 5 } },
    ],
  });
  const b = college(2, { type: "Private", courses: [{ name: "+2 science", level: "+2", fees: "NPR 1,50,000" }], amenities: ["Library"] });
  const rowOf = (tab: Parameters<typeof buildSections>[0], label: string) =>
    buildSections(tab, [a, b]).flatMap((s) => s.rows).find((r) => r.label === label)!;

  it("lines the same program up and scales fees together", () => {
    const { cells } = rowOf("overview", "+2 Science");
    expect(cells.map((c) => (c as Extract<Cell, { kind: "bar" }>).percent)).toEqual([100, 50]);
  });

  it("shows a fee it cannot compare as text, and no fee for a missing program", () => {
    expect(rowOf("overview", "BBA").cells).toEqual([
      { kind: "text", text: "Rs 2,500 per month" },
      { kind: "text", text: "Not offered", look: "muted" },
    ]);
  });

  it("averages ratings and invents none", () => {
    expect(rowOf("overview", "Value for money").cells).toMatchObject([{ text: "4.5" }, { text: "Not rated yet" }]);
  });

  it("matches facilities by meaning and keeps the unknown ones", () => {
    expect(rowOf("facilities", "Library").hideOnDiff).toBe(true);
    expect(rowOf("facilities", "Swimming pool").hideOnDiff).toBe(false);
  });

  it.each([
    ["Transportation", ["College bus"]],
    ["Library & e-library", ["Digital library", "Library"]],
    ["Digital Library", ["Digital library"]],
    ["Computer Lab", ["Computer lab"]],
    ["Science and computer labs", ["Computer lab", "Science laboratories"]],
  ])("files %s under %j", (name, labels) => {
    const rows = buildSections("facilities", [college(5, { amenities: [name] }), college(6)]).flatMap((s) => s.rows);
    expect(rows.filter((r) => r.icon).map((r) => r.label).sort()).toEqual([...labels].sort());
  });

  it("marks equal rows for the differences switch", () => {
    expect(rowOf("overview", "Type").hideOnDiff).toBe(true);
  });

  it("builds every tab for colleges with no data", () => {
    const empty = [college(3), college(4)];
    for (const tab of ["overview", "academics", "facilities", "fees", "admission", "career", "reviews", "photos"] as const) {
      const rows = buildSections(tab, empty).flatMap((s) => s.rows);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.cells.length === 2)).toBe(true);
    }
  });
});
