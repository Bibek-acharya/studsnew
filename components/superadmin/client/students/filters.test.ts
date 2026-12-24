import type { Student } from "@/services/studentAdminApi";
import { applyFilters, lastActive, NO_FILTERS, studentCode, toCsv } from "./filters";

const student = (over: Partial<Student>): Student => ({
  id: 1, first_name: "Asha", last_name: "Rai", email: "a@x.com", phone: "98", image_url: "", status: "active", suspended_until: null,
  joined_at: "2026-12-01T00:00:00Z", last_login_at: null, completion: 100, verified: false, level: "Bachelor", programme: "BBA",
  institution: "", province: "Koshi", district: "Morang", docs: {}, reports: [], warnings: 0, ...over,
});

it("filters by completion and flag, newest first", () => {
  const list = [student({ id: 1 }), student({ id: 2, completion: 40 }), student({ id: 3, joined_at: "2026-12-09T00:00:00Z", docs: { id: { id: 1, file_name: "f", status: "pending" } } })];
  expect(applyFilters(list, { ...NO_FILTERS, completion: "Complete (100%)" }).map((s) => s.id)).toEqual([3, 1]);
  expect(applyFilters(list, { ...NO_FILTERS, flag: "Waiting for verification" }).map((s) => s.id)).toEqual([3]);
});

it("quotes cells and disarms spreadsheet formulas", () => {
  expect(toCsv([student({ first_name: '=HYPERLINK("x")', last_name: "" })])).toContain(`"'=HYPERLINK(""x"")"`);
});

it("formats the student code and how long ago they were active", () => {
  expect(studentCode(student({ id: 7 }))).toBe("STU-2026-0007");
  const now = new Date(2026, 11, 10, 9).getTime();
  expect(lastActive(new Date(2026, 11, 9, 23).toISOString(), now)).toBe("Active Yesterday");
  expect(lastActive(new Date(2026, 10, 10).toISOString(), now)).toBe("Active 30 days ago");
  expect(lastActive(null, now)).toBe("No sign-in recorded");
});
