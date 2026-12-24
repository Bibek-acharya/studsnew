"use client";

import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useCallback, useEffect, useState } from "react";
import SectionHeader from "@/components/institution-zone/dashboard/shared/SectionHeader";
import { staffCounsellingApi, type StaffBooking } from "@/services/counsellingSessionsApi";

type Action = { kind: "confirm" | "decline" | "complete"; booking: StaffBooking };

const STATUSES = ["pending", "confirmed", "completed", "cancelled", "declined"];
const MODES: Record<string, string> = { online: "Online", phone: "Phone", in_person: "In person" };
const TITLES = { confirm: "Confirm session", decline: "Decline session", complete: "Mark as completed" };
const SUBMIT = { confirm: "Confirm session", decline: "Decline session", complete: "Save as completed" };

const button = "rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50";
const primary = `${button} bg-blue-600 text-white hover:bg-blue-700`;
const secondary = `${button} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`;
const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500";

function ActionDialog({ action, onClose, onDone }: { action: Action; onClose: () => void; onDone: () => void }) {
  const [link, setLink] = useState("");
  const [venue, setVenue] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { kind, booking } = action;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (kind === "confirm") await staffCounsellingApi.confirm(booking.id, link.trim(), venue.trim());
      else if (kind === "decline") await staffCounsellingApi.decline(booking.id, text.trim());
      else await staffCounsellingApi.complete(booking.id, text.trim());
      onDone();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn’t work. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="staff-dialog-title" className="flex w-full max-w-md flex-col gap-4 rounded-xl bg-white p-6">
        <h3 id="staff-dialog-title" className="text-lg font-bold text-gray-900">{TITLES[kind]}</h3>
        <p className="text-sm text-gray-600">{booking.student_name}<VerifiedBadge userId={booking.user_id} /> · {booking.topic || booking.interested_course} · {booking.session_date} {booking.session_time}</p>
        {kind === "confirm" && booking.session_mode === "online" && (
          <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
            Meeting link
            <input id="staff-link" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={`${input} font-normal`} />
          </label>
        )}
        {kind === "confirm" && booking.session_mode === "in_person" && (
          <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
            Venue
            <input id="staff-venue" type="text" value={venue} onChange={(e) => setVenue(e.target.value)} className={`${input} font-normal`} />
          </label>
        )}
        {kind === "confirm" && booking.session_mode === "phone" && <p className="text-sm text-gray-600">You will call the student on {booking.student_phone || "their number on file"}.</p>}
        {kind !== "confirm" && (
          <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
            {kind === "decline" ? "Reason (the student sees this)" : "Session notes (the student sees these)"}
            <textarea id="staff-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} className={`${input} font-normal`} />
          </label>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={secondary}>Close</button>
          <button type="button" onClick={submit} disabled={busy} className={primary}>{SUBMIT[kind]}</button>
        </div>
      </div>
    </div>
  );
}

export default function SuperadminCounsellingSection() {
  const [status, setStatus] = useState("pending");
  const [bookings, setBookings] = useState<StaffBooking[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [action, setAction] = useState<Action | null>(null);

  const load = useCallback(
    () =>
      staffCounsellingApi.list(status).then(
        (rows) => {
          setFailed(false);
          setBookings(rows);
        },
        () => setFailed(true),
      ),
    [status],
  );
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <SectionHeader
        title="Counselling requests"
        breadcrumbItems={[{ label: "Dashboard", href: "#" }, { label: "Admission" }, { label: "Counselling requests" }]}
      />
      <div className="mb-4">
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${input} !w-auto capitalize`}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {failed ? (
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
          The requests could not be loaded.
          <button type="button" onClick={() => void load()} className={secondary}>Try again</button>
        </div>
      ) : bookings === null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">No counselling requests here.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookings.map((b) => (
            <li key={b.id} className="flex flex-wrap items-start gap-4 rounded-xl border border-gray-200 bg-white p-4">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-semibold text-gray-900">{b.topic || b.interested_course}</p>
                <p className="text-sm text-gray-600">{b.student_name}<VerifiedBadge userId={b.user_id} /> · {b.student_email}{b.student_phone ? ` · ${b.student_phone}` : ""}</p>
                <p className="text-sm text-gray-600">{b.session_date} {b.session_time} · {MODES[b.session_mode] ?? b.session_mode}</p>
                {b.student_notes && <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-500">{b.student_notes}</p>}
                {b.cancel_reason && <p className="mt-1 text-sm text-gray-500">Cancelled: {b.cancel_reason}</p>}
                {b.decline_reason && <p className="mt-1 text-sm text-gray-500">Declined: {b.decline_reason}</p>}
                {b.staff_notes && <p className="mt-1 text-sm text-gray-500">Notes: {b.staff_notes}</p>}
                {b.rating > 0 && <p className="mt-1 text-sm text-amber-600">Student rating: {b.rating}/5</p>}
              </div>
              <div className="flex gap-2">
                {b.status === "pending" && (
                  <>
                    <button type="button" onClick={() => setAction({ kind: "confirm", booking: b })} className={primary}>Confirm</button>
                    <button type="button" onClick={() => setAction({ kind: "decline", booking: b })} className={secondary}>Decline</button>
                  </>
                )}
                {b.status === "confirmed" && (
                  <button type="button" onClick={() => setAction({ kind: "complete", booking: b })} className={primary}>Mark completed</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {action && <ActionDialog action={action} onClose={() => setAction(null)} onDone={() => { setAction(null); void load(); }} />}
    </div>
  );
}
