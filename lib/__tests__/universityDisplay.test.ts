import { isAdmissionClosed, newestFirst } from "../universityDisplay";

test("admission closes the day after its deadline, Nepal time", () => {
  const now = new Date("2026-12-25T06:00:00Z");
  expect(isAdmissionClosed("2026-12-24", now)).toBe(true);
  expect(isAdmissionClosed("2026-12-25", now)).toBe(false);
  expect(isAdmissionClosed("June 30, 2025", now)).toBe(true);
  expect(isAdmissionClosed("June 30", now)).toBe(false);
  expect(isAdmissionClosed("", now)).toBe(false);
});

test("news is newest first, later-added winning a tie", () => {
  const items = [{ date: "2026-01-01", n: 1 }, { date: "2026-03-01", n: 2 }, { date: "2026-03-01", n: 3 }];
  expect(newestFirst(items).map((i) => i.n)).toEqual([3, 2, 1]);
});
