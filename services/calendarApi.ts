import { apiRequest } from "./api";

export const EVENT_TYPES = ["Admission", "Entrance", "Counselling", "Scholarship", "Event", "Task"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const REMINDER_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 0, label: "None" },
  { minutes: 15, label: "15 minutes before" },
  { minutes: 60, label: "1 hour before" },
  { minutes: 1440, label: "1 day before" },
  { minutes: 10080, label: "1 week before" },
];

/** An event as the calendar page uses it. `start` and `end` are ISO instants. */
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
  type: (EVENT_TYPES as readonly string[]).includes(e.type) ? e.type : "Event",
  start: e.start_date ?? "",
  end: e.end_date ?? "",
  allDay: Boolean(e.all_day),
  location: e.location ?? "",
  link: e.link ?? "",
  notes: e.description ?? "",
  reminderMinutes: e.reminder_minutes ?? 0,
  done: Boolean(e.done),
});

const wire = (i: EventInput) => ({
  title: i.title,
  type: i.type,
  start_date: i.start,
  end_date: i.end,
  all_day: i.allDay,
  location: i.location,
  description: i.notes,
  reminder_minutes: i.reminderMinutes,
});

const BASE = "/api/v1/calendar/events";

export const calendarApi = {
  async list(): Promise<CalendarEvent[]> {
    const res = await apiRequest<{ data: Raw[] | null }>(BASE);
    return (res.data ?? []).map(toEvent);
  },
  async create(input: EventInput): Promise<CalendarEvent> {
    const res = await apiRequest<{ data: Raw }>(BASE, { method: "POST", body: JSON.stringify(wire(input)) });
    return toEvent(res.data);
  },
  async update(id: number, input: EventInput): Promise<CalendarEvent> {
    const res = await apiRequest<{ data: Raw }>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(wire(input)) });
    return toEvent(res.data);
  },
  async setDone(id: number, done: boolean): Promise<CalendarEvent> {
    const res = await apiRequest<{ data: Raw }>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify({ done }) });
    return toEvent(res.data);
  },
  async remove(id: number): Promise<void> {
    await apiRequest(`${BASE}/${id}`, { method: "DELETE" });
  },
};
