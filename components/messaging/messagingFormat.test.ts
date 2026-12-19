import { dayLabel, listTime, sameDay } from "./messagingFormat";

const now = new Date(2026, 11, 19, 15, 30); // 19 Dec 2026, local time

describe("dayLabel", () => {
  it("names today and yesterday, dates the rest", () => {
    expect(dayLabel(new Date(2026, 11, 19, 9, 0), now)).toBe("Today");
    expect(dayLabel(new Date(2026, 11, 18, 23, 59), now)).toBe("Yesterday");
    expect(dayLabel(new Date(2026, 11, 3, 10, 0), now)).toBe("Dec 3");
    expect(dayLabel(new Date(2025, 11, 3, 10, 0), now)).toBe("Dec 3, 2025");
  });
});

describe("listTime", () => {
  it("shows the clock time for today and the day for older messages", () => {
    expect(listTime(new Date(2026, 11, 19, 9, 5), now)).toMatch(/9:05/);
    expect(listTime(new Date(2026, 11, 18, 9, 5), now)).toBe("Yesterday");
    expect(listTime(new Date(2026, 11, 3, 9, 5), now)).toBe("Dec 3");
  });
  it("is empty without a date", () => {
    expect(listTime(null, now)).toBe("");
  });
});

describe("sameDay", () => {
  it("compares calendar days, not 24-hour spans", () => {
    expect(sameDay(new Date(2026, 11, 19, 0, 1), new Date(2026, 11, 19, 23, 59))).toBe(true);
    expect(sameDay(new Date(2026, 11, 18, 23, 59), new Date(2026, 11, 19, 0, 1))).toBe(false);
  });
});
