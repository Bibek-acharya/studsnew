"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarCheck, Clock, MapPin, Phone, Video } from "lucide-react";
import { studentInvitationsApi, type StudentInvitation } from "@/services/counsellingInvitationsApi";
import RetryError from "@/components/user/dashboard/help/RetryError";
import MessageCollegeDialog from "@/components/user/dashboard/applications/MessageCollegeDialog";
import { btnOutline, btnPrimary, card, errorMessage } from "@/components/user/dashboard/posts/postHelpers";
import { dateParts, MODE_LABELS, timeRange } from "./counsellingHelpers";

interface Props {
  notify: (message: string, type?: "success" | "error") => void;
  onChanged: () => void;
}

type Action = "accept" | "decline" | "undo";
const DONE: Record<Action, string> = { accept: "Accepted. It’s in your calendar", decline: "Invitation declined", undo: "Done" };

function badge(i: StudentInvitation) {
  if (i.state === "accepted") return { label: "You’re going", className: "bg-[#E7F6EC] text-[#15803D]" };
  if (i.state === "declined") return { label: "Declined", className: "bg-[#F1F2F6] text-[#5B6178]" };
  return i.open ? { label: "Open session", className: "bg-[#E0F2FE] text-[#0369A1]" } : { label: "Invitation", className: "bg-[#FEF3C7] text-[#B45309]" };
}

function Card({ invitation: i, busy, onRespond, onAsk, onCopy }: { invitation: StudentInvitation; busy: boolean; onRespond: (a: Action) => void; onAsk: () => void; onCopy: () => void }) {
  const date = dateParts(i.date);
  const b = badge(i);
  const ModeIcon = i.mode === "phone" ? Phone : i.mode === "in_person" ? MapPin : Video;
  const full = i.open && i.seatsLeft <= 0;
  return (
    <article className={`${card} flex flex-wrap gap-4 p-5`}>
      <div className="flex w-[72px] shrink-0 flex-col items-center justify-center self-start rounded-xl bg-[#EEF0FF] py-3 text-[#0000F0]">
        {date && (
          <>
            <span className="text-[11px] font-bold tracking-wide">{date.month}</span>
            <span className="text-2xl font-extrabold leading-none">{date.day}</span>
            <span className="text-[11px]">{date.weekday}</span>
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
        {i.college && <strong className="text-sm text-[#2E3450]">{i.college}</strong>}
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-[17px] font-bold text-[#0B1035]">{i.title}</h3>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${b.className}`}>{b.label}</span>
        </div>
        {i.topic && <span className="text-[13px] text-[#5B6178]">{i.topic}</span>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#5B6178]">
          {date && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{date.long} · {timeRange(i.time, i.duration)}</span>}
          <span className="inline-flex items-center gap-1.5"><ModeIcon className="h-4 w-4" aria-hidden="true" />{MODE_LABELS[i.mode] ?? i.mode}{i.venue ? ` · ${i.venue}` : ""}</span>
        </div>
        {i.description && <p className="whitespace-pre-line break-words text-sm text-[#2E3450]">{i.description}</p>}
        {i.prep && <p className="whitespace-pre-line break-words text-sm text-[#2E3450]"><strong>Before the session:</strong> {i.prep}</p>}
        {i.open && i.state === "pending" && !full && <span className="text-xs font-semibold text-[#0369A1]">{i.seatsLeft} {i.seatsLeft === 1 ? "seat" : "seats"} left</span>}
      </div>
      <div className="flex w-full flex-col gap-2 sm:w-44">
        {i.state === "pending" && (
          <>
            <button type="button" disabled={busy || full} onClick={() => onRespond("accept")} className={`${btnPrimary} !h-10`}>
              {full ? "Session full" : i.open ? "Book my seat" : "Accept invitation"}
            </button>
            <button type="button" disabled={busy} onClick={() => onRespond("decline")} className={`${btnOutline} !h-10`}>Decline</button>
          </>
        )}
        {i.state === "accepted" && /^https?:\/\//i.test(i.meetingLink) && (
          <a href={i.meetingLink} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} !h-10`}>
            <Video className="h-4 w-4" aria-hidden="true" />
            Join session
          </a>
        )}
        {i.state === "accepted" && /^https?:\/\//i.test(i.meetingLink) && (
          <button type="button" onClick={onCopy} className={`${btnOutline} !h-10`}>Copy link</button>
        )}
        <button type="button" onClick={onAsk} className={`${btnOutline} !h-10`}>Ask the college</button>
        {i.state !== "pending" && (
          <button type="button" disabled={busy} onClick={() => onRespond("undo")} className={`${btnOutline} !h-10`}>
            {i.state === "accepted" ? "Can’t make it" : "Undo"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function InvitationsTab({ notify, onChanged }: Props) {
  const [list, setList] = useState<StudentInvitation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<StudentInvitation | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(
    () =>
      studentInvitationsApi.list().then(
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

  const respond = async (id: number, action: Action) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await studentInvitationsApi.respond(id, action);
      notify(DONE[action]);
    } catch (e) {
      notify(errorMessage(e, "That didn’t work. Please try again."), "error");
    } finally {
      await load();
      onChanged();
      inFlight.current = false;
      setBusy(false);
    }
  };

  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      notify("Link copied");
    } catch {
      notify("Couldn’t copy the link. Open it instead.", "error");
    }
  };

  if (failed) return <section className={card}><RetryError message="We couldn’t load your invitations." onRetry={load} /></section>;
  if (list === null) return <div aria-busy="true" className={`${card} h-32 animate-pulse`} />;

  const row = (i: StudentInvitation) => <Card key={i.id} invitation={i} busy={busy} onRespond={(a) => void respond(i.id, a)} onAsk={() => setAsking(i)} onCopy={() => void copy(i.meetingLink)} />;
  const active = list.filter((i) => i.state !== "declined");
  const declined = list.filter((i) => i.state === "declined");
  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-sm text-[#5B6178]">Colleges you have messaged or applied to can invite you to counselling sessions. Accepted sessions are added to your calendar.</p>
      {list.length === 0 && (
        <section className={`${card} flex flex-col items-center gap-3.5 px-6 pb-16 pt-14 text-center`}>
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
            <CalendarCheck className="h-10 w-10" aria-hidden="true" />
          </span>
          <h3 className="mt-2 text-[21px] font-bold text-[#0B1035]">No invitations right now</h3>
          <p className="max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">When a college invites you to a counselling session, it shows up here.</p>
        </section>
      )}
      {active.map(row)}
      {declined.length > 0 && <h3 className="mt-2 text-sm font-bold text-[#5B6178]">Declined</h3>}
      {declined.map(row)}
      {asking && <MessageCollegeDialog institutionId={asking.institutionId} college={asking.college} onClose={() => setAsking(null)} />}
    </div>
  );
}
