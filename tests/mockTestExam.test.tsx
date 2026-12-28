/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import MockTestRunner from "@/components/studyResources/mockTests/MockTestRunner";
import { clearAllAttempts, readAttempt, sectionsOf } from "@/lib/mockTestAttempt";
import type { PublicMockTestDetail } from "@/services/mockTestsApi";

const mockSubmit = jest.fn();
let mockUser: { id: number } | null = { id: 7 };

jest.mock("isomorphic-dompurify", () => ({ sanitize: (html: string) => html, addHook: jest.fn() }));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => "/study-resources/mock-test/3",
}));
jest.mock("@/services/AuthContext", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("@/services/mockTestsApi", () => ({
  mockTestsApi: { submitMockTest: (...args: unknown[]) => mockSubmit(...args) },
}));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = jest.fn() as never;

const question = (id: number, topic: string) => ({
  id, topic, question_text: `Question text ${id}`,
  options: [{ id: id * 10 + 1, option_text: `first ${id}` }, { id: id * 10 + 2, option_text: `second ${id}` }],
});
const paper = {
  id: 3, title: "Full mock", description: "", course: "", year: "", duration_minutes: 10, question_count: 3, rating: 0,
  reviews: 0, total_marks: 3, attempts: 4, average_percent: 58, created_at: "",
  questions: [question(1, "Physics"), question(2, "Physics"), question(3, "Chemistry")],
} as PublicMockTestDetail;

let host: HTMLDivElement;
let root: Root;
const mount = async () => {
  root = createRoot(host);
  await act(async () => root.render(<MockTestRunner testId={3} initialTest={paper} />));
};
const reload = async () => {
  await act(async () => root.unmount());
  await mount();
};
const click = async (text: string) => {
  const target = [...host.querySelectorAll<HTMLElement>("button, a, label")].reverse().find((el) => el.textContent?.trim().startsWith(text));
  if (!target) throw new Error(`No "${text}" in: ${host.textContent}`);
  await act(async () => target.click());
};
const start = async () => {
  await click("I have read");
  await click("Start test");
};

beforeEach(async () => {
  jest.useFakeTimers();
  mockUser = { id: 7 };
  mockSubmit.mockReset().mockResolvedValue({
    score: 1, total_questions: 3, score_percent: 33.33, rank_today: 2, ranked_today: 5,
    results: [{ question_id: 1, is_correct: true, selected_option_id: 11, correct_option_id: 11 }],
  });
  localStorage.clear();
  host = document.body.appendChild(document.createElement("div"));
  await mount();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  jest.useRealTimers();
});

test("a part-finished test can be submitted after a warning, and shows the result", async () => {
  await start();
  await click("Afirst 1");
  await act(async () => { jest.advanceTimersByTime(65_000); });
  await click("Submit test");
  expect(host.textContent).toContain("2 questions are still blank");
  await click("Submit now");

  expect(mockSubmit).toHaveBeenCalledWith(3, [{ question_id: 1, option_id: 11 }]);
  for (const text of ["Needs more practice", "1 correct · 0 wrong · 2 unanswered", "#2 of 5", "01:05", "A. first 1", "58%"]) {
    expect(host.textContent).toContain(text);
  }
  expect(readAttempt(3)).toBeNull();
});

test("a reload keeps the answers, and the clock runs on while the page is closed", async () => {
  await start();
  await click("Bsecond 1");
  await click("Save & next");
  await act(async () => root.unmount());
  jest.setSystemTime(Date.now() + 60_000);
  await mount();
  expect(host.textContent).toContain("QUESTION 2 OF 3");
  expect(host.textContent).toContain("1 of 3 answered");
  expect(host.textContent).toContain("09:00");

  await click("Exit");
  await click("Leave test");
  expect(host.textContent).toContain("Test in progress");
  await click("Resume test");
  expect(host.textContent).toContain("QUESTION 2 OF 3");
});

test("time running out submits once by itself", async () => {
  await start();
  await click("Afirst 1");
  await act(async () => { jest.advanceTimersByTime(601_000); });
  expect(mockSubmit).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain("10:00");
});

test("a visitor whose time ran out submits by logging in", async () => {
  mockUser = null;
  await reload();
  await start();
  await click("Afirst 1");
  await act(async () => { jest.advanceTimersByTime(601_000); });
  expect(mockSubmit).not.toHaveBeenCalled();
  expect(host.querySelector('[role=alert] a')?.getAttribute("href")).toContain("/login?redirect=");

  mockUser = { id: 7 };
  await reload();
  expect(mockSubmit).toHaveBeenCalledTimes(1);
});

test("an expired session keeps the answers and offers a login", async () => {
  mockSubmit.mockRejectedValue(Object.assign(new Error("no"), { status: 401 }));
  await start();
  await click("Afirst 1");
  await click("Submit test");
  await click("Submit now");
  expect(host.textContent).toContain("Your session has expired");
  expect(host.textContent).toContain("Log in to submit");
  expect(readAttempt(3)?.answers).toEqual({ 1: 11 });
  clearAllAttempts(); // logout
  expect(readAttempt(3)).toBeNull();
});

test("sections come from topics only when they make a useful few", () => {
  expect(sectionsOf(paper.questions)).toEqual([{ name: "Physics", indexes: [0, 1] }, { name: "Chemistry", indexes: [2] }]);
  expect(sectionsOf([question(1, ""), question(2, "")])).toEqual([]);
  expect(sectionsOf([1, 2, 3, 4, 5, 6, 7].map((id) => question(id, `T${id}`)))).toEqual([]);
});
