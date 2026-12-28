import type { MockTestQuestion } from "@/services/mockTestsApi";

const KEY_PREFIX = "mock_test_attempt_";

/** An attempt in progress, kept in this browser so a reload or a login loses nothing. */
export interface MockTestAttemptDraft {
  startedAt: number;
  /** When the clock runs out; null for a self-paced test. */
  endsAt: number | null;
  current: number;
  /** Question id to option id. */
  answers: Record<number, number>;
  flagged: Record<number, boolean>;
}

export function readAttempt(testId: number): MockTestAttemptDraft | null {
  try {
    return JSON.parse(localStorage.getItem(KEY_PREFIX + testId) || "null");
  } catch {
    return null;
  }
}

export function writeAttempt(testId: number, attempt: MockTestAttemptDraft) {
  try {
    localStorage.setItem(KEY_PREFIX + testId, JSON.stringify(attempt));
  } catch {
    // Storage blocked or full: the test still works, it just can't be resumed.
  }
}

export function clearAttempt(testId: number) {
  try {
    localStorage.removeItem(KEY_PREFIX + testId);
  } catch {}
}

/** On logout, so the next person on this device doesn't get someone else's answers. */
export function clearAllAttempts() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {}
}

export interface MockTestSection {
  name: string;
  /** Positions of its questions in the paper. */
  indexes: number[];
}

/**
 * The paper's sections, taken from question topics because a test has no
 * sections of its own. Empty when topics would not make useful ones: a single
 * group, or so many that the tabs would be a second question palette.
 */
export function sectionsOf(questions: MockTestQuestion[]): MockTestSection[] {
  const groups = new Map<string, number[]>();
  questions.forEach(({ topic }, index) => {
    const name = topic || "Other";
    groups.set(name, [...(groups.get(name) ?? []), index]);
  });
  if (groups.size < 2 || groups.size > 6) return [];
  return [...groups].map(([name, indexes]) => ({ name, indexes }));
}

/** "09:05"; minutes may pass 59 because a test can run for hours. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const two = (value: number) => String(value).padStart(2, "0");
  return `${two(Math.floor(safe / 60))}:${two(safe % 60)}`;
}

/** The exam fills the screen, so the site's navbar and footer stay out of it. */
export const isMockTestExamPath = (pathname: string) =>
  /^\/study-resources\/mock-test\/[^/]+$/.test(pathname);
