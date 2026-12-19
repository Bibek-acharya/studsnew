"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarCheck, Clock, MapPin, Phone, Star, Video } from "lucide-react";
import { counsellingSessionsApi, type CounsellingSession } from "@/services/counsellingSessionsApi";
import { studentInvitationsApi } from "@/services/counsellingInvitationsApi";
import { Toast } from "@/components/ui/Toast";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import RetryError from "@/components/user/dashboard/help/RetryError";
import { btnOutline, btnPrimary, card, errorMessage, field } from "@/components/user/dashboard/posts/postHelpers";
import BookingDialog from "./BookingDialog";
import InvitationsTab from "./InvitationsTab";
import { dateParts, MODE_LABELS, STATUS_BADGES, timeLabel, timeRange } from "./counsellingHelpers";

type Tab = "upcoming" | "past" | "invitations";

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <section className={`${card} flex flex-col items-center gap-3.5 px-6 pb-16 pt-14 text-center`}>
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
        <CalendarCheck className="h-10 w-10" aria-hidden="true" />
      </span>
      <h3 className="mt-2 text-[21px] font-bold text-[#0B1035]">{title}</h3>
      <p className="max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">{text}</p>
      {children}
    </section>
  );
}

interface CardProps {
  session: CounsellingSession;
  onReschedule: () => void;
  onCancel: () => void;
  onFollowUp: () => void;
  onRate: (stars: number) => void;
}

function SessionCard({ session, onReschedule, onCancel, onFollowUp, onRate }: CardProps) {
  const date = dateParts(session.date);
  const badge = STATUS_BADGES[session.status] ?? { label: session.status, className: "bg-[#F1F2F6] text-[#5B6178]" };
  const ModeIcon = session.mode === "phone" ? Phone : session.mode === "in_person" ? MapPin : Video;
  return (
    <article className={`${card} flex flex-wrap gap-4 p-5`}>
      <div className="flex w-[72px] shrink-0 flex-col items-center justify-center self-start rounded-xl bg-[#EEF0FF] py-3 text-[#0000F0]">
        {date ? (
          <>
            <span className="text-[11px] font-bold tracking-wide">{date.month}</span>
            <span className="text-2xl font-extrabold leading-none">{date.day}</span>
            <span className="text-[11px]">{date.weekday}</span>
          </>
        ) : (
          <CalendarCheck className="h-7 w-7" aria-hidden="true" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-[17px] font-bold text-[#0B1035]">{session.topic}</h3>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.className}`}>{badge.label}</span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#5B6178]">
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{date ? `${date.long} · ${timeRange(session.time, 45)}` : `${session.date} ${session.time}`}</span>
          {session.mode && <span className="inline-flex items-center gap-1.5"><ModeIcon className="h-4 w-4" aria-hidden="true" />{MODE_LABELS[session.mode] ?? session.mode}</span>}
        </div>
        {session.college && <span className="text-sm text-[#2E3450]">With {session.college}</span>}
        {session.venue && <span className="text-sm text-[#2E3450]">Venue: {session.venue}</span>}
        {session.notes && <p className="whitespace-pre-line break-words text-sm text-[#2E3450]">{session.notes}</p>}
        {session.status === "declined" && session.declineReason && <p className="text-sm text-[#B91C1C]">{session.declineReason}</p>}
        {session.staffNotes && (
          <div className="flex flex-col gap-1 rounded-xl bg-[#F6F7FB] px-3.5 py-2.5">
            <span className="text-xs font-bold tracking-wide text-[#8A90A8]">SESSION NOTES</span>
            <span className="whitespace-pre-line break-words text-sm text-[#2E3450]">{session.staffNotes}</span>
          </div>
        )}
        {session.status === "completed" && session.source === "platform" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-[#5B6178]">{session.rating ? "You rated this session" : "How was this session?"}</span>
            <div role="radiogroup" aria-label="Rate this session" className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={session.rating === n} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onClick={() => onRate(n)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#F1F2F8]">
                  <Star className={`h-5 w-5 ${n <= session.rating ? "fill-[#F59E0B] text-[#F59E0B]" : "text-[#CDD2E4]"}`} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex w-full flex-col gap-2 sm:w-44">
        {session.upcoming ? (
          <>
            {session.meetingLink && /^https?:\/\//i.test(session.meetingLink) && (
              <a href={session.meetingLink} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} !h-10`}>
                <Video className="h-4 w-4" aria-hidden="true" />
                Join session
              </a>
            )}
            {session.canReschedule && <button type="button" onClick={onReschedule} className={`${btnOutline} !h-10`}>Reschedule</button>}
            {session.canCancel && <button type="button" onClick={onCancel} className={`${btnOutline} !h-10 !text-[#B91C1C]`}>Cancel session</button>}
          </>
        ) : (
          session.source === "platform" && <button type="button" onClick={onFollowUp} className={`${btnOutline} !h-10`}>Book follow-up</button>
        )}
      </div>
    </article>
  );
}

export default function CounsellingPage() {
  const [sessions, setSessions] = useState<CounsellingSession[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openInvitations, setOpenInvitations] = useState(0);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [booking, setBooking] = useState<{ session: CounsellingSession | null; topic?: string } | null>(null);
  const [cancelling, setCancelling] = useState<CounsellingSession | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rating = useRef(false);

  const notify = useCallback((message: string, type: "success" | "error" = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const load = useCallback(
    () =>
      counsellingSessionsApi.list().then(
        (list) => {
          setFailed(false);
          setSessions(list);
        },
        () => setFailed(true),
      ),
    [],
  );
  const loadInvitationCount = useCallback(
    () =>
      studentInvitationsApi.list().then(
        (list) => setOpenInvitations(list.filter((i) => i.state === "pending").length),
        () => undefined,
      ),
    [],
  );
  useEffect(() => {
    void load();
    void loadInvitationCount();
  }, [load, loadInvitationCount]);

  const cancel = async () => {
    if (!cancelling || busy) return;
    setBusy(true);
    try {
      await counsellingSessionsApi.cancel(cancelling, reason.trim());
      notify("Session cancelled");
    } catch (e) {
      notify(errorMessage(e, "The session couldn’t be cancelled. Please try again."), "error");
    } finally {
      setBusy(false);
      setCancelling(null);
      setReason("");
      void load();
    }
  };

  const rate = async (session: CounsellingSession, stars: number) => {
    if (rating.current) return;
    rating.current = true;
    try {
      await counsellingSessionsApi.rate(session.id, stars);
      notify("Thanks for rating the session");
      await load();
    } catch (e) {
      notify(errorMessage(e, "Your rating couldn’t be saved. Please try again."), "error");
    } finally {
      rating.current = false;
    }
  };

  const all = sessions ?? [];
  const upcoming = all.filter((s) => s.upcoming);
  const past = all.filter((s) => !s.upcoming).reverse();
  const next = upcoming.find((s) => s.status === "confirmed" || s.status === "approved") ?? upcoming[0];
  const nextDate = next ? dateParts(next.date) : null;
  const tabs: Array<[Tab, string]> = [
    ["upcoming", `Upcoming (${upcoming.length})`],
    ["past", `Past (${past.length})`],
    ["invitations", openInvitations ? `College invitations (${openInvitations})` : "College invitations"],
  ];
  const stats: Array<[number, string]> = [
    [upcoming.length, "Upcoming sessions"],
    [all.filter((s) => s.status === "completed").length, "Sessions completed"],
    [openInvitations, "Open invitations"],
  ];
  const book = () => setBooking({ session: null });

  if (failed) return <section className={card}><RetryError message="We couldn’t load your sessions." onRetry={load} /></section>;
  if (sessions === null) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => <div key={i} className={`${card} h-32 animate-pulse`} />)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[22px]">
      <section className="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-2xl bg-[#0B1035] px-6 py-7 text-white sm:px-8">
        <div aria-hidden="true" className="absolute -right-20 -top-28 h-[360px] w-[360px] rounded-full bg-[#1E2BD9] opacity-55" />
        <div className="relative flex min-w-0 flex-1 basis-72 flex-col gap-2">
          <h2 className="text-2xl font-bold">Talk to a counsellor, free</h2>
          <p className="max-w-[520px] text-[15px] leading-relaxed text-[#C9CEFF]">Get one-to-one help choosing a course, shortlisting colleges, preparing for entrance exams or finding scholarships. Sessions last 45 minutes.</p>
          {next && (
            <span className="mt-1.5 inline-flex self-start rounded-full bg-white/15 px-3 py-1.5 text-[13px]">
              Next: {next.topic}{nextDate ? ` · ${nextDate.long}, ${timeLabel(next.time)}` : ""}
            </span>
          )}
        </div>
        <div className="relative flex flex-wrap gap-3">
          {stats.map(([value, text]) => (
            <div key={text} className="flex min-w-24 flex-col rounded-xl bg-white/10 px-3.5 py-3">
              <span className="text-2xl font-extrabold">{value}</span>
              <span className="text-xs text-[#C9CEFF]">{text}</span>
            </div>
          ))}
        </div>
        <button type="button" onClick={book} className="relative h-12 rounded-[10px] bg-white px-[22px] text-sm font-semibold text-[#0000F0]">Book a session</button>
      </section>

      <div role="tablist" className="inline-flex flex-wrap gap-1 self-start rounded-xl bg-[#EEF0F6] p-[5px]">
        {tabs.map(([id, text]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`min-h-10 rounded-[9px] px-[18px] text-[15px] font-semibold ${tab === id ? "bg-white text-[#0B1035] shadow-sm" : "text-[#5B6178]"}`}>
            {text}
          </button>
        ))}
      </div>

      {tab === "invitations" ? (
        <InvitationsTab notify={notify} onChanged={loadInvitationCount} />
      ) : (
        <div className="flex flex-col gap-3.5">
          {(tab === "upcoming" ? upcoming : past).map((s) => (
            <SessionCard
              key={`${s.source}-${s.id}`}
              session={s}
              onReschedule={() => setBooking({ session: s })}
              onCancel={() => setCancelling(s)}
              onFollowUp={() => setBooking({ session: null, topic: s.topic })}
              onRate={(n) => void rate(s, n)}
            />
          ))}
          {tab === "upcoming" && upcoming.length === 0 && (
            <Empty title="No counselling sessions booked" text="Talk to a counsellor about colleges, courses, scholarships or studying abroad.">
              <button type="button" onClick={book} className={`${btnPrimary} mt-2`}>Book a session</button>
            </Empty>
          )}
          {tab === "past" && past.length === 0 && <Empty title="No past sessions" text="Sessions you attend are listed here, with notes from the session." />}
        </div>
      )}

      {booking && (
        <BookingDialog
          session={booking.session}
          topic={booking.topic}
          onClose={() => setBooking(null)}
          onSaved={(message) => {
            setBooking(null);
            setTab("upcoming");
            notify(message);
            void load();
          }}
        />
      )}
      {cancelling && (
        <DialogShell
          titleId="cancel-session-title"
          title="Cancel this session?"
          onClose={() => setCancelling(null)}
          locked={busy}
          footer={
            <>
              <button type="button" onClick={() => setCancelling(null)} disabled={busy} className={btnOutline}>Keep it</button>
              <button type="button" onClick={cancel} disabled={busy} className={`${btnPrimary} !bg-[#B91C1C] hover:!bg-[#991B1B]`}>Yes, cancel it</button>
            </>
          }
        >
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[#2E3450]"><strong>{cancelling.topic}</strong> will be cancelled and removed from your calendar.</p>
            {cancelling.source === "platform" && (
              <>
                <label htmlFor="cancel-reason" className="text-[13px] font-semibold text-[#2E3450]">Reason <span className="font-normal text-[#5B6178]">(optional)</span></label>
                <textarea id="cancel-reason" rows={3} value={reason} maxLength={600} disabled={busy} onChange={(e) => setReason(e.target.value)} className={`${field} resize-y py-2.5`} />
              </>
            )}
          </div>
        </DialogShell>
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
