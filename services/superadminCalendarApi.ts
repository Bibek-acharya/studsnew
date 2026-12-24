import { apiRequest } from "./api";

export { REMINDER_OPTIONS } from "./calendarApi";

export const EVENT_TYPES = ["Exam", "Admission", "Review", "Ads", "Meeting", "Task"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface CalendarEvent {
  id: number;
  title: string;
  type: EventType;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  link: string;
  notes: string;
  reminderMinutes: number;
  done: boolean;
}

export type EventInput = Omit<CalendarEvent, "id" | "link" | "done">;

// Wire objects are read field by field in the mapper below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const toEvent = (e: Raw): CalendarEvent => ({
  id: e.id,
  title: e.title ?? "",
  type: e.type,
  start: e.start_date ?? "",
  end: e.end_date ?? "",
  allDay: Boolean(e.all_day),
  location: e.location ?? "",
  // A link typed into "Location or link" is opened from the detail dialog.
  link: /^https?:\/\//i.test(e.location ?? "") ? e.location : "",
  notes: e.description ?? "",
  reminderMinutes: e.reminder_minutes ?? 0,
  done: Boolean(e.done),
});

const wire = (i: EventInput) => ({
  title: i.title,
  type: i.type,
  start_date: i.start,
  // An all-day event has no end; the server takes it from the start.
  end_date: i.end || null,
  all_day: i.allDay,
  location: i.location,
  description: i.notes,
  reminder_minutes: i.reminderMinutes,
});

// "/superadmin" in the path makes apiRequest send the superadmin token.
const BASE = "/api/v1/superadmin/calendar/events";

const send = async (path: string, method: string, body: unknown) =>
  toEvent((await apiRequest<{ data: Raw }>(path, { method, body: JSON.stringify(body) })).data);

export const superadminCalendarApi = {
  async list(): Promise<CalendarEvent[]> {
    const res = await apiRequest<{ data: Raw[] | null }>(BASE);
    return (res.data ?? []).map(toEvent);
  },
  create: (input: EventInput) => send(BASE, "POST", wire(input)),
  update: (id: number, input: EventInput) => send(`${BASE}/${id}`, "PUT", wire(input)),
  setDone: (id: number, done: boolean) => send(`${BASE}/${id}/done`, "PATCH", { done }),
  async remove(id: number): Promise<void> {
    await apiRequest(`${BASE}/${id}`, { method: "DELETE" });
  },
};
