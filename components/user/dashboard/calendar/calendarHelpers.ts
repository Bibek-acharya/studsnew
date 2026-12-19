import type { CalendarEvent, EventInput, EventType } from "@/services/calendarApi";

export const GRID_START = 7;
export const GRID_END = 22;
export const ROW_HEIGHT = 56;
const MIN_EVENT_MIN = 20;

const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar dates are local YYYY-MM-DD strings, so no timezone shifts creep in. */
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const monday = (d: Date) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
export const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const hm = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function toLocalParts(iso: string) {
  const d = new Date(iso);
  return { date: ymd(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

/** Six Monday-first weeks covering the month of `anchor`. */
export function monthCells(anchor: Date): Date[] {
  const start = monday(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export interface Placed {
  event: CalendarEvent;
  startMin: number;
  endMin: number;
  lane: number;
  lanes: number;
}

/** Minutes since midnight for an event on `day`, clipped to the visible hours. */
function span(e: CalendarEvent, day: string) {
  const s = toLocalParts(e.start);
  const end = toLocalParts(e.end || e.start);
  const startMin = s.date === day ? toMin(s.time) : 0;
  const endMin = end.date === day ? toMin(end.time) : 24 * 60;
  const from = Math.max(startMin, GRID_START * 60);
  const to = Math.min(Math.max(endMin, from + MIN_EVENT_MIN), GRID_END * 60);
  return { from, to: Math.max(to, Math.min(from + MIN_EVENT_MIN, GRID_END * 60)) };
}

/** Timed events of one day, with overlapping ones given side-by-side lanes. */
export function layoutDay(events: CalendarEvent[], day: string): Placed[] {
  const timed = events
    .filter((e) => !e.allDay && toLocalParts(e.start).date === day)
    .sort((a, b) => a.start.localeCompare(b.start) || a.id - b.id);
  const laneEnds: number[] = [];
  const groups: Placed[][] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  for (const event of timed) {
    const { from, to } = span(event, day);
    if (from >= groupEnd && group.length) {
      groups.push(group);
      group = [];
      laneEnds.length = 0;
    }
    let lane = laneEnds.findIndex((end) => end <= from);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(to);
    } else laneEnds[lane] = to;
    group.push({ event, startMin: from, endMin: to, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, to);
  }
  if (group.length) groups.push(group);
  for (const g of groups) {
    const lanes = Math.max(...g.map((p) => p.lane)) + 1;
    for (const p of g) p.lanes = lanes;
  }
  return groups.flat();
}

/** Pixels from the top of the grid for the "now" line, or null when it is off the grid. */
export function nowLine(now: Date): number | null {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins < GRID_START * 60 || mins > GRID_END * 60) return null;
  return ((mins - GRID_START * 60) / 60) * ROW_HEIGHT;
}

export const TYPE_STYLES: Record<EventType, { fg: string; bg: string }> = {
  Admission: { fg: "#2563EB", bg: "#EEF3FF" },
  Entrance: { fg: "#9333EA", bg: "#F4ECFE" },
  Counselling: { fg: "#0E7C66", bg: "#E3F5F0" },
  Scholarship: { fg: "#B45309", bg: "#FEF3C7" },
  Event: { fg: "#BE185D", bg: "#FCE8F1" },
  Task: { fg: "#334155", bg: "#E8ECF2" },
};

export interface EventForm {
  id: number | null;
  title: string;
  type: EventType;
  date: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  notes: string;
  reminderMinutes: number;
}

export function newForm(date: string, start: string, type: EventType = "Event", allDay = false): EventForm {
  const end = Math.min(toMin(start) + 60, 23 * 60 + 59);
  return { id: null, title: "", type, date, start, end: `${pad(Math.floor(end / 60))}:${pad(end % 60)}`, allDay, location: "", notes: "", reminderMinutes: 60 };
}

export function formFromEvent(e: CalendarEvent): EventForm {
  const s = toLocalParts(e.start);
  const end = e.allDay || !e.end ? { time: "" } : toLocalParts(e.end);
  const fallback = Math.min(toMin(s.time) + 60, 23 * 60 + 59);
  return {
    id: e.id, title: e.title, type: e.type, date: s.date, start: s.time,
    end: end.time || `${pad(Math.floor(fallback / 60))}:${pad(fallback % 60)}`,
    allDay: e.allDay, location: e.location, notes: e.notes, reminderMinutes: e.reminderMinutes,
  };
}

export interface FormErrors {
  title?: string;
  date?: string;
  time?: string;
  notes?: string;
}

export function validateForm(f: EventForm): FormErrors {
  const errors: FormErrors = {};
  if (!f.title.trim()) errors.title = "Give your event a title.";
  else if (f.title.trim().length > 100) errors.title = "Keep the title under 100 characters.";
  if (!f.date) errors.date = "Choose a date.";
  if (!f.allDay && f.start && f.end && toMin(f.end) <= toMin(f.start)) errors.time = "The end time must be after the start time.";
  if (f.notes.length > 1000) errors.notes = "Notes can be up to 1000 characters.";
  return errors;
}

const at = (date: string, time: string) => {
  const d = parseYmd(date);
  const [h, m] = (time || "00:00").split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

export function formToInput(f: EventForm): EventInput {
  return {
    title: f.title.trim(),
    type: f.type,
    start: f.allDay ? at(f.date, "00:00") : at(f.date, f.start),
    end: f.allDay ? "" : at(f.date, f.end),
    allDay: f.allDay,
    location: f.location.trim(),
    notes: f.notes.trim(),
    reminderMinutes: f.reminderMinutes,
  };
}

export function whenText(e: CalendarEvent): string {
  const s = toLocalParts(e.start);
  const d = parseYmd(s.date);
  const day = `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
  if (e.allDay) return `${day} · All day`;
  const end = e.end ? toLocalParts(e.end).time : "";
  return `${day} · ${hm(toMin(s.time))}${end ? ` – ${hm(toMin(end))}` : ""}`;
}
