// The date maths is shared with the student calendar; it never looks at the event
// type, so the casts below only swap in the superadmin's types.
import * as base from "@/components/user/dashboard/calendar/calendarHelpers";
import type { CalendarEvent, EventInput, EventType } from "@/services/superadminCalendarApi";

export const {
  addDays, GRID_END, GRID_START, hm, MONTHS, monthCells, monday, nowLine, parseYmd, ROW_HEIGHT,
  toLocalParts, toMin, validateForm: baseValidate, WEEKDAYS, ymd,
} = base;

export type EventForm = Omit<base.EventForm, "type"> & { type: EventType };

export const newForm = base.newForm as unknown as (date: string, start: string, type: EventType, allDay?: boolean) => EventForm;
export const formFromEvent = base.formFromEvent as unknown as (e: CalendarEvent) => EventForm;
export const formToInput = base.formToInput as unknown as (f: EventForm) => EventInput;
export const validateForm = baseValidate as unknown as (f: EventForm) => base.FormErrors;
export const layoutDay = base.layoutDay as unknown as (events: CalendarEvent[], day: string) => (Omit<base.Placed, "event"> & { event: CalendarEvent })[];
export const whenText = base.whenText as unknown as (e: CalendarEvent) => string;

export const TYPE_STYLES: Record<EventType, { fg: string; bg: string }> = {
  Exam: { fg: "#9333EA", bg: "#F4ECFE" },
  Admission: { fg: "#2563EB", bg: "#EEF3FF" },
  Review: { fg: "#B91C1C", bg: "#FDECEC" },
  Ads: { fg: "#B45309", bg: "#FEF3C7" },
  Meeting: { fg: "#0E7C66", bg: "#E3F5F0" },
  Task: { fg: "#334155", bg: "#E8ECF2" },
};
