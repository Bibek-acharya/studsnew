"use client";

import { useState } from "react";
import { Bell, Clock, ExternalLink, MapPin } from "lucide-react";
import { REMINDER_OPTIONS, type CalendarEvent } from "@/services/superadminCalendarApi";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { btnOutline } from "@/components/user/dashboard/posts/postHelpers";
import { TYPE_STYLES, whenText } from "./helpers";

interface Props {
  event: CalendarEvent;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleDone: () => Promise<void>;
}

export default function EventDetailDialog({ event: e, onClose, onEdit, onDelete, onToggleDone }: Props) {
  const [busy, setBusy] = useState(false);
  const style = TYPE_STYLES[e.type];
  const reminder = REMINDER_OPTIONS.find((o) => o.minutes === e.reminderMinutes);
  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onToggleDone();
    } finally {
      setBusy(false);
    }
  };
  return (
    <DialogShell
      titleId="event-detail-title"
      title={<span className={e.done ? "line-through" : ""}>{e.title}</span>}
      onClose={onClose}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          <button type="button" onClick={onDelete} className={`${btnOutline} !text-[#B91C1C]`}>Delete</button>
          <span className="flex-1" />
          {e.type === "Task" && (
            <button type="button" onClick={toggle} disabled={busy} className={btnOutline}>{e.done ? "Mark as not done" : "Mark as done"}</button>
          )}
          <button type="button" onClick={onEdit} className={btnOutline}>Edit</button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm text-[#2E3450]">
        <span className="self-start rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: style.bg, color: style.fg }}>{e.type}</span>
        <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-[#5B6178]" aria-hidden="true" />{whenText(e)}</span>
        {e.location && <span className="inline-flex items-center gap-2 break-words"><MapPin className="h-4 w-4 shrink-0 text-[#5B6178]" aria-hidden="true" />{e.location}</span>}
        {e.link && /^https?:\/\//i.test(e.link) && (
          <a href={e.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-[#0000F0]">
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />Open link
          </a>
        )}
        <span className="inline-flex items-center gap-2"><Bell className="h-4 w-4 shrink-0 text-[#5B6178]" aria-hidden="true" />{e.reminderMinutes ? `Reminder ${reminder?.label ?? ""}`.trim() : "No reminder"}</span>
        {e.notes && <p className="whitespace-pre-line break-words">{e.notes}</p>}
      </div>
    </DialogShell>
  );
}
