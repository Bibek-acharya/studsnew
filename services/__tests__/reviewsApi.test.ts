import { apiRequest } from "../api";
import { normalizeSummary, reviewsApi } from "../reviewsApi";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));
const mocked = apiRequest as jest.Mock;
beforeEach(() => mocked.mockReset());

describe("reviewsApi", () => {
  test("list hits the target path and normalizes the envelope", async () => {
    mocked.mockResolvedValue({
      data: {
        summary: { average: 4.5, count: 2, distribution: [1, 1] },
        reviews: [{ id: 1, stars: 5, tags: ["Easy to read"], body: "good", author: "Asha R.", mine: true }],
        mine: null,
      },
    });
    const list = await reviewsApi.list("study-resources", 7, { sort: "highest" });
    expect(mocked.mock.calls[0][0]).toBe("/api/v1/study-resources/7/reviews?sort=highest");
    expect(list.summary.distribution).toEqual([1, 1, 0, 0, 0]);
    expect(list.reviews[0]).toMatchObject({ stars: 5, mine: true, author: "Asha R." });
    expect(list.tags.positive.length).toBeGreaterThan(0);
  });

  test("submit PUTs the review as JSON", async () => {
    mocked.mockResolvedValue({ data: { summary: { average: 5, count: 1, distribution: [1] }, mine: null } });
    await reviewsApi.submit("mock-tests", 3, { stars: 5, tags: [], body: "" });
    expect(mocked).toHaveBeenCalledWith("/api/v1/mock-tests/3/reviews", {
      method: "PUT",
      body: JSON.stringify({ stars: 5, tags: [], body: "" }),
    });
  });

  test("a missing summary becomes zeros", () => {
    expect(normalizeSummary(undefined)).toEqual({ average: 0, count: 0, distribution: [0, 0, 0, 0, 0] });
  });
});
