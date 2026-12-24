"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Flag, GraduationCap, Megaphone, Plus, Search, SquareCheck, Users, type LucideIcon } from "lucide-react";
import { superadminCalendarApi as calendarApi, type CalendarEvent, type EventType } from "@/services/superadminCalendarApi";
import { Toast } from "@/components/ui/Toast";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import RetryError from "@/components/user/dashboard/help/RetryError";
import { btnOutline, btnPrimary, card, errorMessage } from "@/components/user/dashboard/posts/postHelpers";
import EventDetailDialog from "./EventDetailDialog";
import EventFormDialog from "./EventFormDialog";
import {
  addDays, formFromEvent, formToInput, GRID_END, GRID_START, hm, layoutDay, MONTHS, monthCells, monday, newForm, nowLine, parseYmd, ROW_HEIGHT,
  toLocalParts, toMin, TYPE_STYLES, WEEKDAYS, ymd, type EventForm,
} from "./helpers";

type View = "day" | "week" | "month";
type Dialog = { kind: "form"; form: EventForm } | { kind: "detail"; id: number } | { kind: "confirm"; id: number } | null;

const CATEGORIES: Array<{ label: string; type: EventType | null; icon: LucideIcon }> = [
  { label: "All", type: null, icon: CalendarDays },
  { label: "Exams & results", type: "Exam", icon: ClipboardCheck },
  { label: "Admissions", type: "Admission", icon: GraduationCap },
  { label: "Moderation", type: "Review", icon: Flag },
  { label: "Ad campaigns", type: "Ads", icon: Megaphone },
  { label: "Meetings", type: "Meeting", icon: Users },
  { label: "Tasks", type: "Task", icon: SquareCheck },
];
const HOURS = Array.from({ length: GRID_END - GRID_START }, (_, i) => GRID_START + i);
const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const timeLabel = (e: CalendarEvent) => (e.allDay ? "all day" : hm(toMin(toLocalParts(e.start).time)));
const aria = (e: CalendarEvent) => `${e.title}, ${e.type}, ${timeLabel(e)}`;

function Chip({ event, className = "", style, onOpen, children }: { event: CalendarEvent; className?: string; style?: React.CSSProperties; onOpen: () => void; children: React.ReactNode }) {
  const t = TYPE_STYLES[event.type];
  return (
    <button type="button" aria-label={aria(event)} onClick={(e) => { e.stopPropagation(); onOpen(); }}
      className={`overflow-hidden rounded-md border-l-[3px] px-1.5 text-left text-xs font-semibold ${event.done ? "line-through opacity-60" : ""} ${className}`}
      style={{ background: t.bg, color: t.fg, borderLeftColor: t.fg, ...style }}>
      {children}
    </button>
  );
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(() => ymd(new Date()));
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [now, setNow] = useState(() => new Date());
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, type: "success" | "error" = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(
    () =>
      calendarApi.list().then(
        (list) => {
          setFailed(false);
          setEvents(list);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  if (failed) return <section className={card}><RetryError message="We couldn’t load your calendar." onRetry={load} /></section>;
  if (events === null) return <div aria-busy="true" className={`${card} h-96 animate-pulse`} />;

  const todayKey = ymd(now);
  const activeType = CATEGORIES.find((c) => c.label === category)?.type ?? null;
  const q = query.trim().toLowerCase();
  const visible = events.filter((e) => (!activeType || e.type === activeType) && (!q || `${e.title} ${e.notes} ${e.location}`.toLowerCase().includes(q)));
  const anchorDate = parseYmd(anchor);

  const title =
    view === "day"
      ? `${WEEKDAYS[anchorDate.getDay()]}, ${MONTHS[anchorDate.getMonth()]} ${anchorDate.getDate()}, ${anchorDate.getFullYear()}`
      : `${MONTHS[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
  const step = (dir: number) =>
    setAnchor(ymd(view === "day" ? addDays(anchorDate, dir) : view === "week" ? addDays(anchorDate, 7 * dir) : new Date(anchorDate.getFullYear(), anchorDate.getMonth() + dir, 1)));

  const openNew = (date: string, start: string, allDay = false) => setDialog({ kind: "form", form: newForm(date, start, activeType ?? "Meeting", allDay) });
  const slotLabel = (d: Date) => `${WEEKDAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()}`;

  const save = async (form: EventForm) => {
    const input = formToInput(form);
    const saved = form.id === null ? await calendarApi.create(input) : await calendarApi.update(form.id, input);
    setEvents((prev) => (form.id === null ? [...(prev ?? []), saved] : (prev ?? []).map((e) => (e.id === saved.id ? saved : e))));
    setDialog(null);
    if (form.id === null) {
      setAnchor(form.date);
      const d = parseYmd(form.date);
      notify(`“${saved.title}” added to ${MONTHS[d.getMonth()]} ${d.getDate()}`);
    } else notify("Event updated");
  };

  const toggleDone = async (event: CalendarEvent) => {
    try {
      const saved = await calendarApi.setDone(event.id, !event.done);
      setEvents((prev) => (prev ?? []).map((e) => (e.id === saved.id ? saved : e)));
    } catch (e) {
      notify(errorMessage(e, "That couldn’t be saved. Please try again."), "error");
    }
  };

  const remove = async (id: number) => {
    if (deleting) return;
    setDeleting(true);
    try {
      await calendarApi.remove(id);
      setEvents((prev) => (prev ?? []).filter((e) => e.id !== id));
      setDialog(null);
      notify("Event deleted");
    } catch (e) {
      notify(errorMessage(e, "The event couldn’t be deleted. Please try again."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const open = (id: number) => setDialog({ kind: "detail", id });
  const days = view === "day" ? [anchorDate] : Array.from({ length: 7 }, (_, i) => addDays(monday(anchorDate), i));
  const dayEvents = (key: string) => visible.filter((e) => toLocalParts(e.start).date === key);
  const emptyNote = visible.length === 0 ? (q ? `No events match “${query.trim()}”.` : `No ${activeType ? category.toLowerCase() : "events"} yet. Click any time slot or press New to add one.`) : "";
  const detail = dialog?.kind === "detail" ? events.find((e) => e.id === dialog.id) : undefined;
  const confirming = dialog?.kind === "confirm" ? events.find((e) => e.id === dialog.id) : undefined;
  const nowTop = nowLine(now);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Event type" className="flex max-w-full gap-1 no-scrollbar overflow-x-auto rounded-xl bg-[#EEF0F6] p-[5px]">
          {CATEGORIES.map((c) => {
            const on = category === c.label;
            return (
              <button key={c.label} type="button" role="tab" aria-selected={on} onClick={() => setCategory(c.label)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] px-3.5 text-sm font-semibold ${on ? "bg-white text-[#0000F0] shadow-sm" : "text-[#5B6178]"}`}>
                <c.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {c.label}
              </button>
            );
          })}
        </div>
        <span className="hidden flex-1 lg:block" />
        <div className="flex h-[42px] w-full items-center gap-2 rounded-[10px] border border-[#E4E7F2] bg-white px-3 text-[#8A90A8] sm:w-60">
          <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          <label htmlFor="calendar-search" className="sr-only">Search events</label>
          <input id="calendar-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search.." className="min-w-0 flex-1 bg-transparent text-sm text-[#0B1035] outline-none" />
        </div>
        <button type="button" onClick={() => openNew(view === "month" && anchor.slice(0, 7) !== todayKey.slice(0, 7) ? anchor : todayKey === anchor || view === "week" ? todayKey : anchor, `${String(Math.min(Math.max(now.getHours() + 1, GRID_START), GRID_END - 1)).padStart(2, "0")}:00`)} className={btnPrimary}>
          <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
          New
        </button>
      </div>

      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 border-b border-[#E4E7F2] px-4 py-3">
          <h2 aria-live="polite" className="mr-2 text-xl font-bold text-[#0B1035]">{title}</h2>
          <button type="button" onClick={() => setAnchor(todayKey)} className={`${btnOutline} !h-9`}>Today</button>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous" onClick={() => step(-1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#CDD2E4] bg-white"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" aria-label="Next" onClick={() => step(1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#CDD2E4] bg-white"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          <span className="hidden flex-1 sm:block" />
          <div role="tablist" aria-label="Calendar view" className="flex w-full gap-1 rounded-xl bg-[#EEF0F6] p-1 sm:inline-flex sm:w-auto">
            {(["day", "week", "month"] as View[]).map((v) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
                className={`h-8 flex-1 rounded-lg px-3.5 text-sm font-semibold capitalize sm:flex-none ${view === v ? "bg-white text-[#0B1035] shadow-sm" : "text-[#5B6178]"}`}>
                {v === "day" ? "Day" : v === "week" ? "Week" : "Month"}
              </button>
            ))}
          </div>
        </div>
        {emptyNote && (
          <p className="flex items-center gap-2 border-b border-[#EEF0F6] bg-[#FAFBFE] px-4 py-2.5 text-sm text-[#5B6178]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />{emptyNote}
          </p>
        )}

        {view !== "month" ? (
          <div className="no-scrollbar overflow-x-auto">
            <div className={view === "week" ? "min-w-[760px]" : "min-w-[320px]"}>
              <div className="grid border-b border-[#E4E7F2]" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
                <div />
                {days.map((d) => {
                  const isToday = ymd(d) === todayKey;
                  return <div key={ymd(d)} className={`border-b-2 px-2 py-2 text-center text-xs font-bold ${isToday ? "border-[#0000F0] text-[#0000F0]" : "border-transparent text-[#5B6178]"}`}>{SHORT_DAYS[d.getDay()]} {d.getDate()}</div>;
                })}
              </div>
              {days.some((d) => dayEvents(ymd(d)).some((e) => e.allDay)) && (
                <div className="grid border-b border-[#E4E7F2]" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
                  <div className="px-1 py-2 text-right text-[11px] text-[#8A90A8]">All day</div>
                  {days.map((d) => (
                    <div key={ymd(d)} className="flex flex-col gap-1 border-l border-[#EEF0F6] p-1">
                      {dayEvents(ymd(d)).filter((e) => e.allDay).map((e) => <Chip key={e.id} event={e} onOpen={() => open(e.id)} className="h-6 w-full truncate">{e.title}</Chip>)}
                    </div>
                  ))}
                </div>
              )}
              <div className="grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
                <div>
                  {HOURS.map((h) => <div key={h} className="pr-1.5 text-right text-[11px] text-[#8A90A8]" style={{ height: ROW_HEIGHT }}>{hm(h * 60)}</div>)}
                </div>
                {days.map((d) => {
                  const key = ymd(d);
                  const placed = layoutDay(visible, key);
                  return (
                    <div key={key} className={`relative border-l border-[#EEF0F6] ${key === todayKey ? "bg-[#FAFAFF]" : ""}`} style={{ height: HOURS.length * ROW_HEIGHT }}>
                      {HOURS.map((h) => (
                        <button key={h} type="button" aria-label={`Add an event on ${slotLabel(d)} at ${hm(h * 60)}`} onClick={() => openNew(key, `${String(h).padStart(2, "0")}:00`)}
                          className="block w-full border-b border-[#EEF0F6] hover:bg-[#F6F7FB]" style={{ height: ROW_HEIGHT }} />
                      ))}
                      {placed.map((p) => {
                        const short = p.endMin - p.startMin < 50;
                        return (
                          <Chip key={p.event.id} event={p.event} onOpen={() => open(p.event.id)} className="absolute z-10 flex flex-col justify-start py-0.5"
                            style={{ top: ((p.startMin - GRID_START * 60) / 60) * ROW_HEIGHT + 1, height: Math.max(22, ((p.endMin - p.startMin) / 60) * ROW_HEIGHT - 3), left: `${(p.lane / p.lanes) * 100}%`, width: `${100 / p.lanes - 1}%` }}>
                            <span className="truncate">{short ? `${p.event.title} · ${hm(toMin(toLocalParts(p.event.start).time))}` : p.event.title}</span>
                            {!short && <span className="truncate font-normal opacity-80">{hm(toMin(toLocalParts(p.event.start).time))}</span>}
                          </Chip>
                        );
                      })}
                      {key === todayKey && nowTop !== null && (
                        <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0 z-20 border-t-2 border-[#EF4444]" style={{ top: nowTop }}>
                          <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-[#EF4444]" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="no-scrollbar overflow-x-auto">
            <div>
              <div className="grid grid-cols-7 border-b border-[#E4E7F2]">
                {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => <div key={d} className="px-2 py-2 text-center text-xs font-bold text-[#5B6178]">{d}</div>)}
              </div>
              <div className="grid grid-cols-7">
                {monthCells(anchorDate).map((d) => {
                  const key = ymd(d);
                  const inMonth = d.getMonth() === anchorDate.getMonth();
                  const evs = dayEvents(key).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start));
                  return (
                    <div key={key} className={`relative flex min-h-[64px] flex-col gap-1 border-b border-r border-[#EEF0F6] p-1 sm:min-h-[104px] sm:p-1.5 ${inMonth ? "bg-white" : "bg-[#FAFBFE]"}`}>
                      <button type="button" aria-label={`Add an event on ${slotLabel(d)}`} onClick={() => openNew(key, "09:00")} className="absolute inset-0" />
                      <button type="button" aria-label="Open day view" onClick={() => { setAnchor(key); setView("day"); }}
                        className={`relative z-10 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs font-bold ${key === todayKey ? "bg-[#0000F0] text-white" : inMonth ? "text-[#0B1035]" : "text-[#B8BDD1]"}`}>
                        {d.getDate()}
                      </button>
                      {evs.length > 0 && (
                        <span aria-hidden="true" className="pointer-events-none flex flex-wrap gap-0.5 sm:hidden">
                          {evs.slice(0, 4).map((e) => <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: TYPE_STYLES[e.type].fg }} />)}
                        </span>
                      )}
                      {evs.slice(0, 3).map((e) => <Chip key={e.id} event={e} onOpen={() => open(e.id)} className="relative z-10 hidden h-5 w-full truncate sm:block">{e.title}</Chip>)}
                      {evs.length > 3 && (
                        <button type="button" onClick={() => { setAnchor(key); setView("day"); }} className="relative z-10 hidden self-start px-1 text-xs font-semibold text-[#5B6178] sm:block">+{evs.length - 3} more</button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {dialog?.kind === "form" && (
        <EventFormDialog
          key={dialog.form.id ?? "new"}
          initial={dialog.form}
          onClose={() => setDialog(null)}
          onSave={save}
          onDelete={dialog.form.id !== null ? () => setDialog({ kind: "confirm", id: dialog.form.id as number }) : undefined}
        />
      )}
      {detail && (
        <EventDetailDialog
          event={detail}
          onClose={() => setDialog(null)}
          onEdit={() => setDialog({ kind: "form", form: formFromEvent(detail) })}
          onDelete={() => setDialog({ kind: "confirm", id: detail.id })}
          onToggleDone={() => toggleDone(detail)}
        />
      )}
      {confirming && (
        <DialogShell
          titleId="event-delete-title"
          title="Delete this event?"
          onClose={() => setDialog({ kind: "detail", id: confirming.id })}
          locked={deleting}
          footer={
            <>
              <button type="button" onClick={() => setDialog({ kind: "detail", id: confirming.id })} disabled={deleting} className={btnOutline}>Keep it</button>
              <button type="button" onClick={() => void remove(confirming.id)} disabled={deleting} className={`${btnPrimary} !bg-[#B91C1C] hover:!bg-[#991B1B]`}>Delete event</button>
            </>
          }
        >
          <p className="text-sm text-[#2E3450]"><strong>{confirming.title}</strong> will be removed from your calendar. This can’t be undone.</p>
        </DialogShell>
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
