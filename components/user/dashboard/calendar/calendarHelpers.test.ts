import {
  addDays, formToInput, hm, layoutDay, monday, monthCells, newForm, nowLine, parseYmd, toLocalParts, validateForm, ymd, GRID_END, GRID_START,
} from "./calendarHelpers";
import type { CalendarEvent } from "@/services/calendarApi";

const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: 1, title: "x", type: "Task", start: "", end: "", allDay: false, location: "", link: "", notes: "", reminderMinutes: 0, done: false, ...over,
});
const local = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).toISOString();

describe("dates", () => {
  it("formats and parses local calendar dates", () => {
    expect(ymd(new Date(2026, 11, 5))).toBe("2026-12-05");
    expect(ymd(parseYmd("2026-12-05"))).toBe("2026-12-05");
    expect(ymd(addDays(parseYmd("2026-12-30"), 3))).toBe("2027-01-02");
  });
  it("starts the week on Monday", () => {
    expect(ymd(monday(parseYmd("2026-12-20")))).toBe("2026-12-14"); // a Sunday
    expect(ymd(monday(parseYmd("2026-12-21")))).toBe("2026-12-21");
  });
  it("formats clock times", () => {
    expect(hm(7 * 60)).toBe("7 AM");
    expect(hm(12 * 60)).toBe("12 PM");
    expect(hm(15 * 60 + 30)).toBe("3:30 PM");
    expect(hm(0)).toBe("12 AM");
  });
  it("splits an instant into local date and times", () => {
    expect(toLocalParts(local(2026, 12, 23, 9, 5))).toEqual({ date: "2026-12-23", time: "09:05" });
  });
});

describe("month grid", () => {
  it("is always six Monday-first weeks that include the month", () => {
    const cells = monthCells(parseYmd("2026-12-10"));
    expect(cells).toHaveLength(42);
    expect(ymd(cells[0])).toBe("2026-11-30");
    expect(cells.some((c) => ymd(c) === "2026-12-31")).toBe(true);
  });
});

describe("layoutDay", () => {
  it("puts overlapping events in separate lanes and keeps others full width", () => {
    const day = "2026-12-23";
    const placed = layoutDay(
      [
        ev({ id: 1, start: local(2026, 12, 23, 10), end: local(2026, 12, 23, 12) }),
        ev({ id: 2, start: local(2026, 12, 23, 11), end: local(2026, 12, 23, 13) }),
        ev({ id: 3, start: local(2026, 12, 23, 15), end: local(2026, 12, 23, 16) }),
      ],
      day,
    );
    const byId = Object.fromEntries(placed.map((p) => [p.event.id, p]));
    expect([byId[1].lane, byId[2].lane]).toEqual([0, 1]);
    expect(byId[1].lanes).toBe(2);
    expect(byId[3].lane).toBe(0);
  });
  it("clips to the visible hours and gives short events a minimum height", () => {
    const [p] = layoutDay([ev({ start: local(2026, 12, 23, 5), end: local(2026, 12, 23, 5, 5) })], "2026-12-23");
    expect(p.startMin).toBe(GRID_START * 60);
    expect(p.endMin - p.startMin).toBeGreaterThanOrEqual(20);
    const [q] = layoutDay([ev({ start: local(2026, 12, 23, 21), end: local(2026, 12, 24, 3) })], "2026-12-23");
    expect(q.endMin).toBe(GRID_END * 60);
  });
  it("leaves all-day events out", () => {
    expect(layoutDay([ev({ allDay: true, start: local(2026, 12, 23) })], "2026-12-23")).toEqual([]);
  });
});

describe("nowLine", () => {
  it("is null outside the visible hours", () => {
    expect(nowLine(new Date(2026, 11, 23, 3, 0))).toBeNull();
    expect(nowLine(new Date(2026, 11, 23, 12, 0))).toBeGreaterThan(0);
  });
});

describe("form", () => {
  it("starts an hour long, from the slot clicked", () => {
    const f = newForm("2026-12-23", "09:00");
    expect(f).toMatchObject({ date: "2026-12-23", start: "09:00", end: "10:00", allDay: false, reminderMinutes: 60, type: "Event" });
  });
  it("never runs past the end of the day", () => {
    expect(newForm("2026-12-23", "23:30").end).toBe("23:59");
  });
  it("validates", () => {
    const ok = { ...newForm("2026-12-23", "09:00"), title: "Revise" };
    expect(validateForm(ok)).toEqual({});
    expect(validateForm({ ...ok, title: "  " }).title).toBeTruthy();
    expect(validateForm({ ...ok, date: "" }).date).toBeTruthy();
    expect(validateForm({ ...ok, end: "09:00" }).time).toBeTruthy();
    expect(validateForm({ ...ok, allDay: true, end: "08:00" }).time).toBeUndefined();
    expect(validateForm({ ...ok, notes: "a".repeat(1001) }).notes).toBeTruthy();
  });
  it("turns the form into the instants the server stores", () => {
    const input = formToInput({ ...newForm("2026-12-23", "09:00"), title: "  Revise  ", location: " Library " });
    expect(input.title).toBe("Revise");
    expect(input.location).toBe("Library");
    expect(input.start).toBe(local(2026, 12, 23, 9));
    expect(input.end).toBe(local(2026, 12, 23, 10));
    const allDay = formToInput({ ...newForm("2026-12-23", "09:00"), title: "x", allDay: true });
    expect(allDay.start).toBe(local(2026, 12, 23));
    expect(allDay.end).toBe("");
  });
});
