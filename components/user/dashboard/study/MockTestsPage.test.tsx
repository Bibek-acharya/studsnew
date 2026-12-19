/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import MockTestsPage from "./MockTestsPage";
import { mockTestsApi, type MockTestHistoryItem } from "@/services/mockTestsApi";
import { studyClassApi } from "@/services/studyClassApi";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/services/mockTestsApi", () => ({
  ...jest.requireActual("@/services/mockTestsApi"),
  mockTestsApi: { getMyHistory: jest.fn(), getMyProgress: jest.fn(), listMockTests: jest.fn(), getAttempt: jest.fn(), getMockTest: jest.fn() },
}));
jest.mock("@/services/studyClassApi", () => ({
  ...jest.requireActual("@/services/studyClassApi"),
  studyClassApi: { get: jest.fn(), set: jest.fn() },
}));
jest.mock("@/components/studyResources/mockTests/MockTestResultView", () => ({
  __esModule: true,
  default: ({ result }: { result: { score: number } }) => <div>review-view score {result.score}</div>,
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = mockTestsApi as unknown as Record<string, jest.Mock>;
const cls = studyClassApi as unknown as Record<string, jest.Mock>;

const run = (over: Partial<MockTestHistoryItem> = {}): MockTestHistoryItem => ({
  attemptId: 1, testId: 2, title: "Physics Unit 1", subject: "Physics", difficulty: "Hard", score: 8, total: 10, percent: 80, at: "2026-12-01T10:00:00Z", ...over,
});
const test1 = { id: 3, title: "Chemistry Mock", difficulty: "Easy", test_type: "Full-length", board: "NEB", question_count: 75, duration_minutes: 90, total_marks: 75, rating: 0, reviews: 0, attempts: 4, description: "", course: "", year: "", created_at: "" };

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
const text = () => box.textContent ?? "";
const find = (label: string) => {
  const hits = Array.from(box.querySelectorAll("button,[role=tab]")).filter(
    (b) => b.getAttribute("aria-label") === label || b.textContent?.trim().startsWith(label),
  );
  if (!hits.length) throw new Error(`no control "${label}" in: ${text().slice(0, 400)}`);
  return hits[0] as HTMLElement;
};
const click = async (label: string) => { await act(async () => { find(label).click(); }); await flush(); };
async function mount() { await act(async () => { root.render(<MockTestsPage />); }); await flush(); }

beforeEach(() => {
  Object.values(api).forEach((m) => m.mockReset());
  cls.get.mockReset(); cls.set.mockReset();
  cls.get.mockResolvedValue({ level: "Grade 10 (SEE)", faculty: "School" });
  api.getMyProgress.mockResolvedValue({ taken: 3, average_percent: 62, best_percent: 80, last: null });
  api.getMyHistory.mockResolvedValue([
    run(),
    run({ attemptId: 2, title: "Maths Unit 2", percent: 30, score: 3 }),
    run({ attemptId: 3, title: "English Unit 3", percent: 40, score: 4 }),
  ]);
  api.listMockTests.mockResolvedValue({ items: [test1], total: 1, page: 1, limit: 6 });
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => { act(() => root.unmount()); box.remove(); });

describe("MockTestsPage", () => {
  it("shows the stats from the server's progress summary", async () => {
    await mount();
    expect(text()).toContain("Tests taken");
    expect(text()).toContain("62%");
    expect(text()).toContain("80%");
    expect(text()).toContain("Pass mark is 40%");
  });

  it("recommends tests for the class and links each to its test page", async () => {
    await mount();
    expect(api.listMockTests).toHaveBeenCalledWith(
      expect.objectContaining({ sort: "popular", limit: 6, facets: { level: ["Grade 10 (SEE)"], faculty: ["School"] } }),
    );
    expect(text()).toContain("Chemistry Mock");
    expect(text()).toContain("75 questions · 90 min");
    const start = Array.from(box.querySelectorAll("a")).find((a) => a.textContent === "Start test");
    expect(start?.getAttribute("href")).toBe("/study-resources/mock-test/3");
  });

  it("splits the history into passed and not passed at 40%", async () => {
    await mount();
    expect(find("All").textContent).toContain("3");
    expect(find("Passed").textContent).toContain("2");
    expect(find("Not passed").textContent).toContain("1");
    await click("Not passed");
    const rows = box.querySelectorAll("[role=row]");
    expect(Array.from(rows).map((r) => r.textContent).join("|")).toContain("Maths Unit 2");
    expect(Array.from(rows).map((r) => r.textContent).join("|")).not.toContain("Physics Unit 1");
  });

  it("opens a past attempt for review", async () => {
    api.getMockTest.mockResolvedValue({ id: 2, title: "Physics Unit 1", questions: [] });
    api.getAttempt.mockResolvedValue({ score: 8, total_questions: 10, score_percent: 80, results: [] });
    await mount();
    const review = Array.from(box.querySelectorAll("[role=row] button")).find((b) => b.textContent === "Review") as HTMLElement;
    await act(async () => { review.click(); });
    await flush();
    expect(api.getAttempt).toHaveBeenCalledWith(2, 1);
    expect(document.body.textContent).toContain("review-view score 8");
  });

  it("explains when a reviewed test no longer exists", async () => {
    api.getMockTest.mockRejectedValue(new Error("not found"));
    api.getAttempt.mockResolvedValue({ score: 8, total_questions: 10, score_percent: 80, results: [] });
    await mount();
    const review = Array.from(box.querySelectorAll("[role=row] button")).find((b) => b.textContent === "Review") as HTMLElement;
    await act(async () => { review.click(); });
    await flush();
    expect(document.body.textContent).toContain("no longer available");
  });

  it("shows an empty state for a student with no attempts", async () => {
    api.getMyProgress.mockResolvedValue({ taken: 0, average_percent: 0, best_percent: 0, last: null });
    api.getMyHistory.mockResolvedValue([]);
    await mount();
    expect(text()).toContain("You haven’t taken a mock test yet");
    expect(text()).toContain("—");
  });

  it("offers a retry when history fails to load", async () => {
    api.getMyHistory.mockRejectedValueOnce(new Error("history down")).mockResolvedValue([run()]);
    await mount();
    expect(text()).toContain("history down");
    await click("Try again");
    expect(text()).toContain("Physics Unit 1");
  });
});
