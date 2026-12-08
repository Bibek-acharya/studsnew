import {
  appendFacetParams,
  countFacetSelection,
  parseFacetOptions,
} from "../catalogFacets";

describe("catalogFacets", () => {
  test("a selection becomes one comma-joined parameter per facet", () => {
    const search = new URLSearchParams();
    appendFacetParams(search, {
      level: ["Bachelor", "Master"],
      subject: [],
      board: ["TU"],
    });
    expect(search.toString()).toBe("level=Bachelor%2CMaster&board=TU");
  });

  test("counts every ticked value", () => {
    expect(countFacetSelection({ level: ["a", "b"], board: ["c"] })).toBe(3);
  });

  test("parses the facets envelope and drops blank values", () => {
    expect(
      parseFacetOptions({
        facets: { level: [{ value: "Bachelor", count: 3 }, { value: " ", count: 1 }] },
      }),
    ).toEqual({ level: [{ value: "Bachelor", count: 3 }] });
  });
});
