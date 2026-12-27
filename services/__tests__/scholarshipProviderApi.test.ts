import {
  scholarshipProviderApi,
  getCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from "../scholarshipProviderApi";
import { apiRequest } from "../api";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));

const request = apiRequest as jest.Mock;
const BASE = "/api/v1/scholarship-providers";

beforeEach(() => request.mockReset().mockResolvedValue({ data: { id: 1 } }));

// The *_new fields are columns of their own on the backend, so they are sent
// under their own names.
const payload = {
  title: "Test Scholarship",
  scholarship_types_new: [{ type: "Merit" }],
  faqs_new: [{ question: "Test?" }],
} as never;

test("createScholarship posts the payload unchanged", async () => {
  await scholarshipProviderApi.createScholarship(payload);
  expect(request).toHaveBeenCalledWith(`${BASE}/scholarships`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
});

test("updateScholarship puts the payload and unwraps data", async () => {
  await expect(
    scholarshipProviderApi.updateScholarship(123, payload),
  ).resolves.toEqual({ id: 1 });
  expect(request).toHaveBeenCalledWith(`${BASE}/scholarships/123`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
});

test("getCalendarEvents returns the events", async () => {
  await expect(getCalendarEvents()).resolves.toEqual({ id: 1 });
  expect(request).toHaveBeenCalledWith(`${BASE}/calendar-events`);
});

test("createCalendarEvent posts and returns the event", async () => {
  await expect(createCalendarEvent({ title: "New" })).resolves.toEqual({ id: 1 });
  expect(request).toHaveBeenCalledWith(`${BASE}/calendar-events`, {
    method: "POST",
    body: JSON.stringify({ title: "New" }),
  });
});

test("updateCalendarEvent puts to the event", async () => {
  await updateCalendarEvent(1, { title: "Updated" });
  expect(request).toHaveBeenCalledWith(
    `${BASE}/calendar-events/1`,
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify({ title: "Updated" }),
    }),
  );
});

test("deleteCalendarEvent deletes the event", async () => {
  await deleteCalendarEvent(1);
  expect(request).toHaveBeenCalledWith(`${BASE}/calendar-events/1`, {
    method: "DELETE",
  });
});
