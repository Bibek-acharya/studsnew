/**
 * @jest-environment jsdom
 */
import { apiRequest } from "../api";
import { mockTestsApi } from "../mockTestsApi";
import { studyClassApi, classLabel, parseClassLabel, CLASS_OPTIONS } from "../studyClassApi";
import { studyResourcesApi } from "../studyResourcesApi";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));
const request = apiRequest as jest.Mock;
beforeEach(() => request.mockReset());

describe("saved study resources", () => {
  it("lists the student's saved resources for one type", async () => {
    request.mockResolvedValue({ data: { study_resources: [{ id: 3, title: "Notes" }] } });
    const items = await studyResourcesApi.listSavedResources("study-notes");
    expect(items).toEqual([{ id: 3, title: "Notes" }]);
    expect(request).toHaveBeenCalledWith(
      "/api/v1/study-resources/saved?type=study-notes&limit=100",
      expect.anything(),
    );
  });

  it("reads a missing list as empty", async () => {
    request.mockResolvedValue({ data: {} });
    expect(await studyResourcesApi.listSavedResources("syllabus")).toEqual([]);
  });
});

describe("studyClassApi", () => {
  it("reads and saves the class", async () => {
    request.mockResolvedValueOnce({ data: { level: "Grade 12", faculty: "Science" } });
    expect(await studyClassApi.get()).toEqual({ level: "Grade 12", faculty: "Science" });
    expect(request).toHaveBeenLastCalledWith("/api/v1/user/study-class");
    request.mockResolvedValueOnce({ data: { level: "Master", faculty: "Law" } });
    await studyClassApi.set({ level: "Master", faculty: "Law" });
    expect(request).toHaveBeenLastCalledWith("/api/v1/user/study-class", {
      method: "PUT",
      body: JSON.stringify({ level: "Master", faculty: "Law" }),
    });
  });

  it("round-trips the label the picker shows", () => {
    expect(classLabel({ level: "Grade 11", faculty: "Management" })).toBe("Grade 11 · Management");
    expect(classLabel({ level: "", faculty: "" })).toBe("");
    expect(parseClassLabel("Bachelor · Medicine & Health")).toEqual({ level: "Bachelor", faculty: "Medicine & Health" });
    expect(parseClassLabel("")).toEqual({ level: "", faculty: "" });
    expect(CLASS_OPTIONS).toContain("Grade 10 (SEE) · School");
    expect(CLASS_OPTIONS.length).toBe(33);
  });
});

describe("mock test history", () => {
  it("maps attempts and best score", async () => {
    request.mockResolvedValue({
      data: { attempts: [{ attempt_id: 5, test_id: 2, title: "Physics", subject: "Physics", difficulty: "Hard", score: 8, total_questions: 10, percent: 80, at: "2026-12-01T10:00:00Z" }] },
    });
    const rows = await mockTestsApi.getMyHistory();
    expect(rows).toEqual([
      { attemptId: 5, testId: 2, title: "Physics", subject: "Physics", difficulty: "Hard", score: 8, total: 10, percent: 80, at: "2026-12-01T10:00:00Z" },
    ]);
    expect(request).toHaveBeenCalledWith("/api/v1/user/mock-test-history");
  });

  it("progress carries best_percent and the attempt review is fetched", async () => {
    request.mockResolvedValueOnce({ data: { taken: 2, average_percent: 65, best_percent: 80, last: null } });
    expect((await mockTestsApi.getMyProgress()).best_percent).toBe(80);
    request.mockResolvedValueOnce({ data: { score: 8, total_questions: 10, score_percent: 80, results: [] } });
    const r = await mockTestsApi.getAttempt(2, 5);
    expect(r.score).toBe(8);
    expect(request).toHaveBeenLastCalledWith("/api/v1/mock-tests/2/attempts/5");
  });
});
