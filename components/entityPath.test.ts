import { entityId, entityPath, queryString } from "../lib/seo/entityPath";

describe("entity addresses", () => {
  it("adds the name after the ID and reads the ID back", () => {
    const path = entityPath("/find-college", "inst_106", "Bhaktapur Multiple Campus");
    expect(path).toBe("/find-college/inst_106-bhaktapur-multiple-campus");
    expect(entityId(path.split("/")[2])).toBe("inst_106");
    expect(entityId("84-neb")).toBe("84");
    expect(entityId("8")).toBe("8");
  });

  it("falls back to the bare ID when a name has no Latin letters", () => {
    expect(entityPath("/universities", 5, "नेपाल")).toBe("/universities/5");
    expect(entityPath("/universities", 5)).toBe("/universities/5");
  });

  it("leaves unrecognised segments alone and keeps the query", () => {
    expect(entityId("tribhuvan-university")).toBe("tribhuvan-university");
    expect(queryString({ tab: "courses", x: undefined })).toBe("?tab=courses");
    expect(queryString({})).toBe("");
  });
});
