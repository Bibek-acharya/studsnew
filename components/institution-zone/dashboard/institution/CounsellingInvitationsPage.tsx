"use client";

import { useCallback, useEffect, useState } from "react";
import { collegeInvitationsApi, type CollegeInvitation, type InvitationInput } from "@/services/counsellingInvitationsApi";

const button = "rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50";
const primary = `${button} bg-blue-600 text-white hover:bg-blue-700`;
const secondary = `${button} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`;
const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-blue-500";
const label = "flex flex-col gap-1 text-sm font-semibold text-gray-700";
const MODES: Record<string, string> = { online: "Online", phone: "Phone", in_person: "In person" };

function message(e: unknown) {
  return e instanceof Error && e.message ? e.message : "That didn’t work. Please try again.";
}

function Modal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[90vh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-xl bg-white p-6">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        {children}
      </div>
    </div>
  );
}

function NewInvitation({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [students, setStudents] = useState<{ id: number; name: string }[]>([]);
  const [form, setForm] = useState<InvitationInput>({ title: "", topic: "", date: "", time: "", duration: 45, mode: "online", meeting_link: "", venue: "", description: "", prep: "", seats: 20, student_id: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (patch: Partial<InvitationInput>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    collegeInvitationsApi.eligibleStudents().then(setStudents, () => setError("The list of students could not be loaded."));
  }, []);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await collegeInvitationsApi.create(form);
      onCreated();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  };

  return (
    <Modal title="New counselling invitation">
      <label className={label}>
        Who is it for?
        <select id="inv-audience" value={form.student_id ?? ""} onChange={(e) => set({ student_id: e.target.value ? Number(e.target.value) : null })} className={input}>
          <option value="">Open to all students who have messaged or applied to us</option>
          {students.map((s) => <option key={s.id} value={s.id}>Only {s.name}</option>)}
        </select>
      </label>
      {form.student_id === null && (
        <label className={label}>
          Seats
          <input id="inv-seats" type="number" min={1} max={1000} value={form.seats} onChange={(e) => set({ seats: Number(e.target.value) })} className={input} />
        </label>
      )}
      <label className={label}>
        Title
        <input id="inv-title" value={form.title} maxLength={160} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. BSc CSIT open day" className={input} />
      </label>
      <label className={label}>
        Topic (optional)
        <input id="inv-topic" value={form.topic} maxLength={120} onChange={(e) => set({ topic: e.target.value })} placeholder="e.g. Admission process" className={input} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className={label}>Date<input id="inv-date" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} className={input} /></label>
        <label className={label}>Start time<input id="inv-time" type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} className={input} /></label>
        <label className={label}>Minutes<input id="inv-duration" type="number" min={10} max={480} value={form.duration} onChange={(e) => set({ duration: Number(e.target.value) })} className={input} /></label>
      </div>
      <label className={label}>
        How
        <select id="inv-mode" value={form.mode} onChange={(e) => set({ mode: e.target.value })} className={input}>
          {Object.entries(MODES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      {form.mode === "online" && (
        <label className={label}>
          Meeting link (students see it only after they accept)
          <input id="inv-link" type="url" value={form.meeting_link} onChange={(e) => set({ meeting_link: e.target.value })} placeholder="https://" className={input} />
        </label>
      )}
      {form.mode === "in_person" && (
        <label className={label}>
          Venue
          <input id="inv-venue" value={form.venue} maxLength={300} onChange={(e) => set({ venue: e.target.value })} className={input} />
        </label>
      )}
      <label className={label}>
        Description (optional)
        <textarea id="inv-description" rows={3} value={form.description} maxLength={2000} onChange={(e) => set({ description: e.target.value })} className={input} />
      </label>
      <label className={label}>
        What should students prepare? (optional)
        <textarea id="inv-prep" rows={2} value={form.prep} maxLength={1000} onChange={(e) => set({ prep: e.target.value })} className={input} />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={busy} className={secondary}>Close</button>
        <button type="button" onClick={submit} disabled={busy} className={primary}>Send invitation</button>
      </div>
    </Modal>
  );
}

export default function CounsellingInvitationsPage() {
  const [list, setList] = useState<CollegeInvitation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [cancelling, setCancelling] = useState<CollegeInvitation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      collegeInvitationsApi.list().then(
        (rows) => {
          setFailed(false);
          setList(rows);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async () => {
    if (!cancelling || busy) return;
    setBusy(true);
    setError("");
    try {
      await collegeInvitationsApi.cancel(cancelling.id);
      setCancelling(null);
      void load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Counselling invitations</h1>
          <p className="text-sm text-gray-500">Invite students who have messaged or applied to your college to a counselling session.</p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className={primary}>New invitation</button>
      </div>
      {failed ? (
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
          The invitations could not be loaded.
          <button type="button" onClick={() => void load()} className={secondary}>Try again</button>
        </div>
      ) : list === null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">You haven’t sent any invitations yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((i) => (
            <li key={i.id} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-semibold text-gray-900">{i.title}</p>
                  <p className="text-sm text-gray-600">{i.date} {i.time} · {i.duration} min · {MODES[i.mode] ?? i.mode}</p>
                  <p className="text-sm text-gray-500">{i.open ? `${i.seats - i.seatsLeft} of ${i.seats} seats taken` : "For one student"}</p>
                </div>
                {i.status === "cancelled" ? (
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">Cancelled</span>
                ) : (
                  <button type="button" onClick={() => { setError(""); setCancelling(i); }} className={`${secondary} !text-red-600`}>Cancel invitation</button>
                )}
              </div>
              {i.responses.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {i.responses.map((r, n) => (
                    <li key={n} className={`rounded-full px-2.5 py-1 text-xs font-medium ${r.state === "accepted" ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {r.name} · {r.state}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {creating && <NewInvitation onClose={() => setCreating(false)} onCreated={() => { setCreating(false); void load(); }} />}
      {cancelling && (
        <Modal title="Cancel this invitation?">
          <p className="text-sm text-gray-600">{cancelling.title} will disappear for students, and anyone who accepted will be told it’s cancelled.</p>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCancelling(null)} disabled={busy} className={secondary}>Keep it</button>
            <button type="button" onClick={cancel} disabled={busy} className={`${button} bg-red-600 text-white hover:bg-red-700`}>Yes, cancel it</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
