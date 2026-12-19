"use client";

import { useRef, useState } from "react";
import { counsellingSessionsApi, type BookingInput, type CounsellingSession, type SessionMode } from "@/services/counsellingSessionsApi";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { btnOutline, btnPrimary, errorMessage, field } from "@/components/user/dashboard/posts/postHelpers";
import { dateError, MODE_LABELS, nepalToday, SLOTS, timeLabel, TOPICS } from "./counsellingHelpers";

interface Props {
  /** The session being moved, or null for a new booking. */
  session: CounsellingSession | null;
  /** Preselected topic for a follow-up. */
  topic?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const label = "text-[13px] font-semibold text-[#2E3450]";
const choice = (on: boolean) => `h-10 rounded-[10px] border px-3 text-[13px] font-semibold ${on ? "border-[#0000F0] bg-[#F5F6FF] text-[#0000F0]" : "border-[#E4E7F2] bg-white text-[#2E3450]"}`;

export default function BookingDialog({ session, topic, onClose, onSaved }: Props) {
  const [form, setForm] = useState<BookingInput>(() =>
    session
      ? { topic: session.topic, mode: session.mode as SessionMode, date: session.date, time: SLOTS.includes(session.time) ? session.time : "", notes: session.notes, phone: session.phone }
      : { topic: topic || TOPICS[0], mode: "online", date: "", time: "", notes: "", phone: "" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [minDate] = useState(() => nepalToday(Date.now() + 86400000));
  const inFlight = useRef(false);

  const problem = dateError(form.date);
  const topics = TOPICS.includes(form.topic) ? TOPICS : [form.topic, ...TOPICS];
  const [tried, setTried] = useState(false);
  const errors = {
    date: !form.date ? "Choose a date." : problem,
    time: form.time ? "" : "Choose a time.",
    notes: form.notes.trim().length < 10 ? "Tell us a little more (at least 10 characters)." : "",
    phone: form.mode === "phone" && !/^\+?[0-9 ]{7,15}$/.test(form.phone.trim()) ? "Enter a phone number we can call." : "",
  };
  const invalid = Object.values(errors).some(Boolean);
  const cannot = busy;

  const save = async () => {
    if (cannot || inFlight.current) return;
    if (invalid) {
      setTried(true);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    const input = { ...form, notes: form.notes.trim(), phone: form.mode === "phone" ? form.phone.trim() : "" };
    try {
      if (session) await counsellingSessionsApi.reschedule(session.id, input);
      else await counsellingSessionsApi.book(input);
      onSaved(session ? "New time sent for confirmation" : "Session requested. We’ll confirm it soon");
    } catch (e) {
      setError(errorMessage(e, "That couldn’t be saved. Please try again."));
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <DialogShell
      titleId="booking-title"
      title={session ? "Reschedule session" : "Book a counselling session"}
      onClose={onClose}
      locked={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={btnOutline}>Cancel</button>
          <button type="button" onClick={save} disabled={cannot} className={btnPrimary}>{session ? "Save new time" : "Confirm booking"}</button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <label className={`flex flex-col gap-1.5 ${label}`}>
          What do you want help with?
          <select value={form.topic} disabled={busy} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={`${field} h-11 font-normal`}>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <div className="flex flex-col gap-1.5">
          <span id="booking-mode" className={label}>How do you want to meet?</span>
          <div role="radiogroup" aria-labelledby="booking-mode" className="grid grid-cols-3 gap-2">
            {(Object.keys(MODE_LABELS) as SessionMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={form.mode === m} disabled={busy} onClick={() => setForm({ ...form, mode: m })} className={choice(form.mode === m)}>{MODE_LABELS[m]}</button>
            ))}
          </div>
        </div>
        {form.mode === "phone" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="booking-phone" className={label}>Phone number</label>
            <input id="booking-phone" type="tel" value={form.phone} disabled={busy} maxLength={40} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${field} h-11`} />
            {tried && errors.phone && <span role="alert" className="text-xs text-[#B91C1C]">{errors.phone}</span>}
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="booking-date" className={label}>Date</label>
          <input id="booking-date" type="date" min={minDate} value={form.date} disabled={busy} onChange={(e) => setForm({ ...form, date: e.target.value })} className={`${field} h-11`} />
          {(problem || (tried && errors.date)) && <span role="alert" className="text-xs text-[#B91C1C]">{problem || errors.date}</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <span id="booking-time" className={label}>Time</span>
          <div role="radiogroup" aria-labelledby="booking-time" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {SLOTS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={form.time === t} disabled={busy} onClick={() => setForm({ ...form, time: t })} className={choice(form.time === t)}>{timeLabel(t)}</button>
            ))}
          </div>
          {tried && errors.time && <span role="alert" className="text-xs text-[#B91C1C]">{errors.time}</span>}
          <span className="text-xs text-[#5B6178]">Nepal time. We’ll confirm the slot before the session.</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="booking-notes" className={label}>What should we know before the session?</label>
          <textarea id="booking-notes" rows={3} value={form.notes} disabled={busy} maxLength={600} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${field} resize-y py-2.5`} />
          {tried && errors.notes && <span role="alert" className="text-xs text-[#B91C1C]">{errors.notes}</span>}
        </div>
        {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
      </div>
    </DialogShell>
  );
}
