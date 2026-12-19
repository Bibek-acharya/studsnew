jest.mock("../api", () => ({ apiRequest: jest.fn() }));

import { apiRequest } from "../api";
import { calendarApi } from "../calendarApi";

const request = apiRequest as jest.Mock;
const raw = {
  id: 4, title: "Physics revision", description: "Chapters 3-5", start_date: "2026-12-23T10:00:00Z", end_date: "2026-12-23T11:30:00Z",
  location: "Library", link: "", type: "Task", all_day: false, done: true, reminder_minutes: 60,
};
beforeEach(() => request.mockReset());

describe("calendarApi", () => {
  it("lists events and maps them", async () => {
    request.mockResolvedValue({ data: [raw] });
    expect(await calendarApi.list()).toEqual([
      { id: 4, title: "Physics revision", notes: "Chapters 3-5", start: "2026-12-23T10:00:00Z", end: "2026-12-23T11:30:00Z", location: "Library", link: "", type: "Task", allDay: false, done: true, reminderMinutes: 60 },
    ]);
    expect(request).toHaveBeenCalledWith("/api/v1/calendar/events");
  });

  it("reads a null list as empty and an unknown type as Event", async () => {
    request.mockResolvedValue({ data: null });
    expect(await calendarApi.list()).toEqual([]);
    request.mockResolvedValue({ data: [{ ...raw, type: "weird" }] });
    expect((await calendarApi.list())[0].type).toBe("Event");
  });

  it("creates with the wire field names", async () => {
    request.mockResolvedValue({ data: raw });
    await calendarApi.create({ title: "T", type: "Task", start: "2026-12-23T10:00:00Z", end: "2026-12-23T11:00:00Z", allDay: false, location: "L", notes: "N", reminderMinutes: 15 });
    const [path, options] = request.mock.calls[0];
    expect(path).toBe("/api/v1/calendar/events");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ title: "T", type: "Task", start_date: "2026-12-23T10:00:00Z", end_date: "2026-12-23T11:00:00Z", all_day: false, location: "L", description: "N", reminder_minutes: 15 });
  });

  it("sends an all-day event without an end", async () => {
    request.mockResolvedValue({ data: raw });
    await calendarApi.create({ title: "T", type: "Admission", start: "2026-12-23T00:00:00Z", end: "", allDay: true, location: "", notes: "", reminderMinutes: 0 });
    expect(JSON.parse(request.mock.calls[0][1].body).end_date).toBe("");
  });

  it("updates and sets done", async () => {
    request.mockResolvedValue({ data: raw });
    await calendarApi.update(4, { title: "T2", type: "Event", start: "2026-12-23T10:00:00Z", end: "2026-12-23T11:00:00Z", allDay: false, location: "", notes: "", reminderMinutes: 0 });
    expect(request.mock.calls[0][0]).toBe("/api/v1/calendar/events/4");
    expect(request.mock.calls[0][1].method).toBe("PUT");
    expect(JSON.parse(request.mock.calls[0][1].body).location).toBe("");
    request.mockReset();
    request.mockResolvedValue({ data: raw });
    await calendarApi.setDone(4, true);
    expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ done: true });
  });

  it("deletes", async () => {
    request.mockResolvedValue({});
    await calendarApi.remove(4);
    expect(request).toHaveBeenCalledWith("/api/v1/calendar/events/4", { method: "DELETE" });
  });
});
