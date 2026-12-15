"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { supportApi, type SupportTicketDetail } from "@/services/support.api";
import DialogShell from "./DialogShell";
import { HELP_TOPICS } from "./helpTopics";
import {
  FILE_ACCEPT,
  MESSAGE_MAX,
  SUBJECT_MAX,
  canSubmitTicket,
  fileError,
  supportErrorMessage,
} from "./supportHelpers";
import { btnGhost, btnPrimary, fieldInput, fieldLabel } from "./helpStyles";

export { canSubmitTicket, fileError };

interface NewTicketDrawerProps {
  /** Pre-selected topic key, or "" for none. */
  initialTopic: string;
  onClose: () => void;
  onCreated: (ticket: SupportTicketDetail) => void;
}

export default function NewTicketDrawer({ initialTopic, onClose, onCreated }: NewTicketDrawerProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileMsg, setFileMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const topicRef = useRef<HTMLSelectElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);

  const valid = canSubmitTicket({ topic, subject, message });

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const err = fileError(f);
    setFileMsg(err);
    setFile(err ? null : f);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const ticket = await supportApi.create({
        topic,
        subject: subject.trim(),
        message: message.trim(),
        attachment: file ?? undefined,
      });
      onCreated(ticket);
    } catch (err) {
      setFormError(supportErrorMessage(err, "We couldn’t send your ticket. Please try again."));
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const subjectLen = subject.trim().length;
  const messageLen = message.trim().length;

  return (
    <form onSubmit={submit} noValidate>
      <DialogShell
        titleId="tk-title"
        title={
          <h2 id="tk-title" className="text-[19px] font-bold">
            Create a support ticket
          </h2>
        }
        onClose={onClose}
        locked={submitting}
        initialFocusRef={initialTopic ? subjectRef : topicRef}
        footer={
          <>
            <button type="button" onClick={onClose} disabled={submitting} className={btnGhost}>
              Cancel
            </button>
            <button type="submit" disabled={!valid || submitting} className={btnPrimary}>
              {submitting ? "Sending…" : "Send ticket"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tk-topic" className={fieldLabel}>
            Topic <span className="text-[#B91C1C]">*</span>
          </label>
          <select
            id="tk-topic"
            ref={topicRef}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            required
            disabled={submitting}
            className={`${fieldInput} h-[46px]`}
          >
            <option value="">Choose a topic</option>
            {HELP_TOPICS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tk-subject" className={fieldLabel}>
            Subject <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="tk-subject"
            ref={subjectRef}
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={SUBJECT_MAX}
            required
            disabled={submitting}
            aria-describedby="tk-subject-hint"
            placeholder="e.g. Can’t open a past paper"
            className={`${fieldInput} h-[46px]`}
          />
          <span id="tk-subject-hint" className="text-xs text-[#5B6178]">
            {subjectLen > 0 && subjectLen < 5 ? "At least 5 characters" : "5 to 120 characters"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tk-message" className={fieldLabel}>
            What happened? <span className="text-[#B91C1C]">*</span>
          </label>
          <textarea
            id="tk-message"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
            maxLength={MESSAGE_MAX}
            required
            disabled={submitting}
            aria-describedby="tk-message-count"
            placeholder="Tell us what you were doing, what you expected and what went wrong"
            className={`${fieldInput} resize-y py-[10px]`}
          />
          <span className="flex justify-between gap-2 text-xs text-[#5B6178]">
            <span>{messageLen > 0 && messageLen < 10 ? "At least 10 characters" : ""}</span>
            <span id="tk-message-count" aria-live="polite">
              {message.length}/{MESSAGE_MAX}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <span id="tk-file-label" className={fieldLabel}>
            Screenshot
          </span>
          <input
            id="tk-file"
            ref={fileInput}
            type="file"
            accept={FILE_ACCEPT}
            onChange={onFile}
            disabled={submitting}
            aria-labelledby="tk-file-label"
            aria-describedby="tk-file-hint"
            className="sr-only"
          />
          {file ? (
            <span className="flex items-center gap-2 self-start rounded-[10px] border border-[#CDD2E4] bg-[#F6F7FB] py-2 pl-3 pr-1 text-sm text-[#0B1035]">
              <Paperclip className="h-4 w-4 shrink-0 text-[#5B6178]" aria-hidden="true" />
              <span className="max-w-[220px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setFile(null)}
                disabled={submitting}
                aria-label={`Remove ${file.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={submitting}
              aria-describedby="tk-file-hint"
              className={`${btnGhost} h-10 self-start`}
            >
              <Upload className="h-[15px] w-[15px]" aria-hidden="true" />
              Attach an image or PDF
            </button>
          )}
          <span
            id="tk-file-hint"
            className={`text-xs ${fileMsg ? "font-medium text-[#B91C1C]" : "text-[#5B6178]"}`}
            role={fileMsg ? "alert" : undefined}
          >
            {fileMsg ??
              (file
                ? `Attached: ${file.name}`
                : "Optional · PNG, JPG or PDF up to 5 MB. A screenshot helps us understand the problem")}
          </span>
        </div>

        {formError && (
          <p role="alert" className="rounded-[10px] bg-[#FDECEC] px-[14px] py-[10px] text-sm text-[#B91C1C]">
            {formError}
          </p>
        )}
      </DialogShell>
    </form>
  );
}
