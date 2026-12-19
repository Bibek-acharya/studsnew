/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import CalendarPage from "./CalendarPage";
import { calendarApi, type CalendarEvent } from "@/services/calendarApi";

jest.mock("@/services/calendarApi", () => ({
  ...jest.requireActual("@/services/calendarApi"),
  calendarApi: { list: jest.fn(), create: jest.fn(), update: jest.fn(), setDone: jest.fn(), remove: jest.fn() },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = calendarApi as unknown as Record<string, jest.Mock>;

// Wednesday 23 December 2026, 10:00 local. The visible week is 21-27 December.
const NOW = new Date(2026, 11, 23, 10, 0);
const local = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).toISOString();
const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: 1, title: "Physics mock test due", type: "Task", start: local(24, 17), end: local(24, 18), allDay: false, location: "", link: "", notes: "Required by Dr. Joshi", reminderMinutes: 60, done: false, ...over,
});
const data = [
  ev({}),
  ev({ id: 2, title: "Scholarship webinar", type: "Scholarship", start: local(22, 14), end: local(22, 15, 30), location: "Online", notes: "" }),
  ev({ id: 3, title: "BSc CSIT form closes", type: "Admission", allDay: true, start: local(25, 0), end: "" }),
];

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const byLabel = (label: string | RegExp) =>
  Array.from(document.querySelectorAll("button")).filter((b) => {
    const l = b.getAttribute("aria-label") ?? b.textContent?.trim() ?? "";
    return typeof label === "string" ? l === label : label.test(l);
  });
const click = async (label: string | RegExp, index = 0) => {
  const all = byLabel(label);
  if (!all[index]) throw new Error(`no button ${label} #${index}`);
  await act(async () => { all[index].click(); });
  await flush();
};
const type = (selector: string, value: string) => {
  const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
};
const render = async (list: CalendarEvent[] = data) => {
  api.list.mockResolvedValue(list);
  await act(async () => { root.render(<CalendarPage />); });
  await flush();
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
  jest.useRealTimers();
});

describe("CalendarPage", () => {
  it("shows the week with its events, an all-day row and category counts", async () => {
    await render();
    expect(text()).toContain("December 2026");
    expect(byLabel(/^Physics mock test due, Task/)).toHaveLength(1);
    expect(byLabel(/^Scholarship webinar, Scholarship/)).toHaveLength(1);
    expect(byLabel(/^BSc CSIT form closes, Admission, all day/)).toHaveLength(1);
    expect(text()).toContain("All day");
    const all = byLabel(/^All\d/)[0];
    expect(all.textContent).toContain("3");
  });

  it("filters by category and says so when nothing matches", async () => {
    await render();
    await click(/^Tasks/);
    expect(byLabel(/^Scholarship webinar/)).toHaveLength(0);
    expect(byLabel(/^Physics mock test due/)).toHaveLength(1);
    await click(/^Counselling/);
    expect(text()).toContain("No counselling yet");
  });

  it("searches titles, notes and locations", async () => {
    await render();
    type("#calendar-search", "joshi");
    expect(byLabel(/^Physics mock/)).toHaveLength(1);
    expect(byLabel(/^Scholarship webinar/)).toHaveLength(0);
    type("#calendar-search", "zzz");
    expect(text()).toContain("No events match “zzz”.");
  });

  it("moves between weeks, days and months", async () => {
    await render();
    await click("Next");
    expect(text()).not.toContain("Physics mock test due, Task");
    await click("Today");
    expect(byLabel(/^Physics mock/)).toHaveLength(1);
    await click("Day");
    expect(text()).toContain("Wednesday, December 23, 2026");
    await click("Next");
    expect(text()).toContain("Thursday, December 24, 2026");
    expect(byLabel(/^Physics mock/)).toHaveLength(1);
    await click("Month");
    expect(text()).toContain("MON");
    await click("Next");
    expect(text()).toContain("January 2027");
  });

  it("shows +N more in a crowded month cell and opens that day", async () => {
    const crowded = Array.from({ length: 5 }, (_, i) => ev({ id: 10 + i, title: `Study ${i}`, start: local(23, 9 + i), end: local(23, 10 + i) }));
    await render(crowded);
    await click("Month");
    expect(text()).toContain("+2 more");
    await click("+2 more");
    expect(text()).toContain("Wednesday, December 23, 2026");
  });

  it("creates an event from a time slot and shows it", async () => {
    api.create.mockImplementation(async (input) => ev({ id: 99, ...input, type: input.type }));
    await render();
    await click("Add an event on Friday December 25 at 9 AM");
    expect((document.querySelector("#event-date") as HTMLInputElement).value).toBe("2026-12-25");
    expect((document.querySelector("#event-start") as HTMLInputElement).value).toBe("09:00");
    expect((document.querySelector("#event-end") as HTMLInputElement).value).toBe("10:00");
    type("#event-title", "  Chemistry revision ");
    type("#event-reminder", "1440");
    await click("Save event");
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({
      title: "Chemistry revision", type: "Event", allDay: false, reminderMinutes: 1440,
      start: local(25, 9), end: local(25, 10),
    }));
    expect(byLabel(/^Chemistry revision, Event/)).toHaveLength(1);
    expect(text()).toContain("added to December 25");
  });

  it("opens a new event for the toolbar button, on the current day", async () => {
    await render();
    await click("New");
    expect((document.querySelector("#event-date") as HTMLInputElement).value).toBe("2026-12-23");
    expect((document.querySelector("#event-start") as HTMLInputElement).value).toBe("11:00");
  });

  it("does not send an invalid event and says what is wrong", async () => {
    await render();
    await click("New");
    await click("Save event");
    expect(text()).toContain("Give your event a title.");
    type("#event-title", "Revision");
    type("#event-end", "10:00");
    await click("Save event");
    expect(text()).toContain("The end time must be after the start time.");
    expect(api.create).not.toHaveBeenCalled();
  });

  it("hides the times for an all-day event and sends no end", async () => {
    api.create.mockImplementation(async (input) => ev({ id: 98, ...input }));
    await render();
    await click("New");
    await click("All day");
    expect(document.querySelector("#event-start")).toBeNull();
    type("#event-title", "Form deadline");
    await click("Save event");
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ allDay: true, end: "" }));
  });

  it("keeps the form and shows the server's reason when saving fails", async () => {
    api.create.mockRejectedValue(new Error("A link must start with https://"));
    await render();
    await click("New");
    type("#event-title", "Revision");
    await click("Save event");
    expect(text()).toContain("A link must start with https://");
    expect((document.querySelector("#event-title") as HTMLInputElement).value).toBe("Revision");
  });

  it("sends one request for a double click on Save", async () => {
    let resolve: (e: CalendarEvent) => void = () => {};
    api.create.mockReturnValue(new Promise((r) => { resolve = r; }));
    await render();
    await click("New");
    type("#event-title", "Revision");
    const save = byLabel("Save event")[0];
    await act(async () => { save.click(); save.click(); });
    expect(api.create).toHaveBeenCalledTimes(1);
    await act(async () => { resolve(ev({ id: 77, title: "Revision" })); });
  });

  it("shows an event's details and edits it", async () => {
    api.update.mockImplementation(async (id, input) => ev({ id, ...input }));
    await render();
    await click(/^Scholarship webinar/);
    expect(text()).toContain("Online");
    expect(text()).toContain("Reminder 1 hour before");
    await click("Edit");
    expect((document.querySelector("#event-title") as HTMLInputElement).value).toBe("Scholarship webinar");
    expect((document.querySelector("#event-location") as HTMLInputElement).value).toBe("Online");
    type("#event-location", "");
    type("#event-title", "Scholarship webinar (moved)");
    await click("Save event");
    expect(api.update).toHaveBeenCalledWith(2, expect.objectContaining({ title: "Scholarship webinar (moved)", location: "" }));
    expect(byLabel(/^Scholarship webinar \(moved\)/)).toHaveLength(1);
  });

  it("deletes only after confirmation", async () => {
    api.remove.mockResolvedValue(undefined);
    await render();
    await click(/^Scholarship webinar/);
    await click("Delete");
    expect(api.remove).not.toHaveBeenCalled();
    await click("Delete event");
    expect(api.remove).toHaveBeenCalledWith(2);
    expect(byLabel(/^Scholarship webinar/)).toHaveLength(0);
  });

  it("marks a task done and back, through the server", async () => {
    api.setDone.mockImplementation(async (id, done) => ev({ id, done }));
    await render();
    await click(/^Physics mock test due/);
    await click("Mark as done");
    expect(api.setDone).toHaveBeenCalledWith(1, true);
    expect(byLabel("Mark as not done")).toHaveLength(1);
  });

  it("offers Mark as done only for tasks", async () => {
    await render();
    await click(/^Scholarship webinar/);
    expect(byLabel("Mark as done")).toHaveLength(0);
  });

  it("offers a retry when the calendar fails to load", async () => {
    api.list.mockRejectedValueOnce(new Error("down"));
    await act(async () => { root.render(<CalendarPage />); });
    await flush();
    expect(text()).toContain("We couldn’t load your calendar");
    api.list.mockResolvedValue(data);
    await click("Try again");
    expect(byLabel(/^Physics mock/)).toHaveLength(1);
  });
});
