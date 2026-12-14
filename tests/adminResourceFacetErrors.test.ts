import {
  EMPTY_FACET_VALUES,
  facetErrors,
} from "../components/superadmin/client/StudyResourceFacetFields";

const full = {
  ...EMPTY_FACET_VALUES,
  level: "Bachelor",
  faculty: "Science",
  subject: "Physics",
  board: "TU",
};

describe("admin resource form follows the public upload rules", () => {
  it("requires the core fields", () => {
    const errors = facetErrors("study-notes", "Hi", "", EMPTY_FACET_VALUES);
    expect(Object.keys(errors).sort()).toEqual(
      ["board", "faculty", "level", "subject", "title"].sort(),
    );
  });

  it("accepts a complete notes upload", () => {
    expect(facetErrors("study-notes", "Physics notes", "", full)).toEqual({});
  });

  it("needs exam year and type for past papers", () => {
    const errors = facetErrors("past-questions", "Physics 2080", "", full);
    expect(errors.year).toBeDefined();
    expect(errors.examType).toBeDefined();
  });

  it("needs time and difficulty for model papers", () => {
    const errors = facetErrors("model-questions", "Physics model", "", full);
    expect(errors.examMinutes).toBeDefined();
    expect(errors.difficulty).toBeDefined();
  });

  it("does not ask videos for document-only fields", () => {
    expect(facetErrors("video-lectures", "Physics lecture", "", full)).toEqual({});
  });
});
