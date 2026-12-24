jest.mock("../api", () => ({ apiRequest: jest.fn() }));

import { apiRequest } from "../api";
import { superadminCalendarApi } from "../superadminCalendarApi";

const request = apiRequest as jest.Mock;

it("uses the superadmin endpoints and sends no end for an all-day event", async () => {
  request.mockResolvedValue({ data: { id: 1, type: "Meeting", location: "https://meet.example/x" } });
  const saved = await superadminCalendarApi.create({ title: "T", type: "Meeting", start: "2026-12-23T00:00:00Z", end: "", allDay: true, location: "", notes: "", reminderMinutes: 0 });
  expect(request.mock.calls[0][0]).toBe("/api/v1/superadmin/calendar/events");
  expect(JSON.parse(request.mock.calls[0][1].body).end_date).toBeNull();
  expect(saved.link).toBe("https://meet.example/x");

  await superadminCalendarApi.setDone(1, true);
  expect(request.mock.calls[1][0]).toBe("/api/v1/superadmin/calendar/events/1/done");
});
