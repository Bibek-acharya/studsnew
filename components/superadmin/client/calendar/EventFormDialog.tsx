"use client";

import { useRef, useState } from "react";
import { EVENT_TYPES, REMINDER_OPTIONS } from "@/services/superadminCalendarApi";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { btnOutline, btnPrimary, errorMessage, field } from "@/components/user/dashboard/posts/postHelpers";
import { TYPE_STYLES, validateForm, type EventForm } from "./helpers";

interface Props {
  initial: EventForm;
  onClose: () => void;
  /** Resolves when saved; throws to keep the dialog open with the message. */
  onSave: (form: EventForm) => Promise<void>;
  onDelete?: () => void;
}

const label = "text-sm font-semibold text-[#0B1035]";
const err = "text-xs text-[#B91C1C]";

export default function EventFormDialog({ initial, onClose, onSave, onDelete }: Props) {
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const set = (patch: Partial<EventForm>) => setForm((f) => ({ ...f, ...patch }));

  const errors = validateForm(form);
  const shown = { title: tried ? errors.title : undefined, date: tried ? errors.date : undefined, time: errors.time, notes: errors.notes };

  const save = async () => {
    setTried(true);
    if (Object.keys(errors).length > 0 || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await onSave(form);
    } catch (e) {
      setError(errorMessage(e, "That couldn’t be saved. Please try again."));
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <DialogShell
      titleId="event-form-title"
      title={form.id === null ? "New event" : "Edit event"}
      onClose={onClose}
      locked={busy}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          {onDelete && <button type="button" onClick={onDelete} disabled={busy} className={`${btnOutline} !text-[#B91C1C]`}>Delete</button>}
          <span className="flex-1" />
          <button type="button" onClick={onClose} disabled={busy} className={btnOutline}>Cancel</button>
          <button type="button" onClick={save} disabled={busy} className={btnPrimary}>Save event</button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-title" className={label}>Title <span className="text-[#B91C1C]">*</span></label>
          <input id="event-title" type="text" value={form.title} maxLength={100} disabled={busy} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Physics revision, college visit, entrance form deadline" className={`${field} h-11`} />
          {shown.title && <span role="alert" className={err}>{shown.title}</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <span id="event-type-label" className={label}>Type</span>
          <div role="radiogroup" aria-labelledby="event-type-label" className="flex flex-wrap gap-2">
            {EVENT_TYPES.map((t) => {
              const on = form.type === t;
              return (
                <button key={t} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => set({ type: t })}
                  className="inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-semibold"
                  style={{ borderColor: on ? TYPE_STYLES[t].fg : "#E4E7F2", background: on ? TYPE_STYLES[t].bg : "#fff", color: on ? TYPE_STYLES[t].fg : "#2E3450" }}>
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: TYPE_STYLES[t].fg }} />
                  {t}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
            <label htmlFor="event-date" className={label}>Date <span className="text-[#B91C1C]">*</span></label>
            <input id="event-date" type="date" value={form.date} disabled={busy} onChange={(e) => set({ date: e.target.value })} className={`${field} h-11`} />
            {shown.date && <span role="alert" className={err}>{shown.date}</span>}
          </div>
          <div className="flex h-11 items-center gap-2.5">
            <span id="event-allday-label" className={label}>All day</span>
            <button type="button" role="switch" aria-label="All day" aria-checked={form.allDay} disabled={busy} onClick={() => set({ allDay: !form.allDay })}
              className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${form.allDay ? "justify-end bg-[#0000F0]" : "justify-start bg-[#CDD2E4]"}`}>
              <span className="h-5 w-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>
        {!form.allDay && (
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-start" className={label}>Starts</label>
                <input id="event-start" type="time" step={900} value={form.start} disabled={busy} onChange={(e) => set({ start: e.target.value })} className={`${field} h-11`} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-end" className={label}>Ends</label>
                <input id="event-end" type="time" step={900} value={form.end} disabled={busy} onChange={(e) => set({ end: e.target.value })} className={`${field} h-11`} />
              </div>
            </div>
            {shown.time && <span role="alert" className={err}>{shown.time}</span>}
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-location" className={label}>Location or link <span className="font-normal text-[#5B6178]">(optional)</span></label>
          <input id="event-location" type="text" value={form.location} maxLength={300} disabled={busy} onChange={(e) => set({ location: e.target.value })} placeholder="e.g. Exam hall B, or a meeting link" className={`${field} h-11`} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-notes" className={label}>Notes <span className="font-normal text-[#5B6178]">(optional)</span></label>
          <textarea id="event-notes" rows={3} value={form.notes} disabled={busy} onChange={(e) => set({ notes: e.target.value })} placeholder="What to prepare, documents to bring, chapters to revise…" className={`${field} resize-y py-2.5`} />
          <span className={shown.notes ? err : "text-xs text-[#5B6178]"}>{shown.notes ?? `${form.notes.length}/1000`}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-reminder" className={label}>Reminder</label>
          <select id="event-reminder" value={form.reminderMinutes} disabled={busy} onChange={(e) => set({ reminderMinutes: Number(e.target.value) })} className={`${field} h-11`}>
            {REMINDER_OPTIONS.map((o) => <option key={o.minutes} value={o.minutes}>{o.label}</option>)}
          </select>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
      </div>
    </DialogShell>
  );
}
