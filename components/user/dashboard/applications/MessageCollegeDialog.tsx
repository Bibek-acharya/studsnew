"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { myApplicationsApi } from "@/services/myApplicationsApi";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { btnOutline, btnPrimary, errorMessage, field } from "@/components/user/dashboard/posts/postHelpers";

interface Props {
  institutionId: number;
  college: string;
  onClose: () => void;
}

/** Writes the first message to a college, then opens the dashboard chat on it. */
export default function MessageCollegeDialog({ institutionId, college, onClose }: Props) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  // Stable across retries, so a resend after a lost response is recognisable.
  const [clientId] = useState(() => `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const send = async () => {
    const content = text.trim();
    if (!content || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await myApplicationsApi.messageCollege(institutionId, content, clientId);
      onClose();
      router.push("/user/dashboard/chat");
    } catch (e) {
      setError(errorMessage(e, "Your message could not be sent. Please try again."));
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <DialogShell
      titleId="message-college-title"
      title={`Message ${college || "the college"}`}
      onClose={onClose}
      locked={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={btnOutline}>Cancel</button>
          <button type="button" onClick={send} disabled={busy || !text.trim()} className={btnPrimary}>Send message</button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="message-college-text" className="text-[13px] font-semibold text-[#2E3450]">Your message</label>
        <textarea id="message-college-text" rows={5} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} className={`${field} resize-y py-2.5`} />
        {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
      </div>
    </DialogShell>
  );
}
