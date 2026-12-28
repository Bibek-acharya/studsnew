"use client";

import { useState } from "react";
import { toast } from "sonner";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { useAuth } from "@/services/AuthContext";
import { messageApi } from "@/services/message.api";
import type { CompareCollege } from "./compareData";

const LABEL = "flex flex-col gap-1.5 text-sm font-semibold text-[#374151]";
const FIELD = "h-12 rounded-md border border-[#aab2c0] bg-white px-3.5 text-base font-normal text-[#1f2937]";

export default function AskCollegeDialog({ college, onClose }: { college: CompareCollege; onClose: () => void }) {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  // One ID per dialog, so a retry after a dropped reply cannot send the question twice.
  const [messageId] = useState(() => crypto.randomUUID());

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    if (!field("question")) return;
    setSending(true);
    try {
      await messageApi.createConversation({
        institution_id: college.institutionId,
        subject: `Admission question - ${field("program")}`,
        content: `Name: ${field("name")}\nPhone: ${field("phone")}\nProgram: ${field("program")}\n\n${field("question")}`,
        client_message_id: messageId,
      });
      toast.success(`Question sent to ${college.name}`);
      onClose();
    } catch {
      toast.error("Could not send your question. Please try again.");
      setSending(false);
    }
  };

  return (
    <DialogShell
      titleId="ask-college-title"
      title={<h2 id="ask-college-title" className="text-xl font-bold leading-7 text-[#111827]">Ask about admission</h2>}
      onClose={onClose}
      locked={sending}
    >
      <form onSubmit={send} className="flex flex-col gap-3.5">
        <p className="text-[15px] text-[#4b5563]">Ask {college.name} about fees, seats or entrance dates.</p>
        <label className={LABEL}>
          Your name
          <input name="name" required autoComplete="name" defaultValue={`${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()} className={FIELD} />
        </label>
        <label className={LABEL}>
          Phone number
          <input name="phone" type="tel" required autoComplete="tel" defaultValue={user?.phone ?? ""} className={FIELD} />
        </label>
        <label className={LABEL}>
          Program
          <select name="program" className={FIELD}>
            <option>Not sure yet</option>
            {college.programs.map((program) => (
              <option key={program.key}>{program.name}</option>
            ))}
          </select>
        </label>
        <label className={LABEL}>
          Your question
          <textarea name="question" required rows={3} maxLength={500} className={`${FIELD} h-auto resize-y py-3`} />
        </label>
        <button type="submit" disabled={sending} className="h-[50px] rounded-md bg-brand-blue text-base font-bold text-white hover:bg-brand-hover disabled:opacity-60">
          {sending ? "Sending..." : "Send question"}
        </button>
      </form>
    </DialogShell>
  );
}
