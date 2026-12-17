"use client";

import { useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { invitesApi, type SendResult } from "@/services/invitesApi";
import { clampChars } from "../help/supportHelpers";
import { btnPrimary, card, fieldInput, fieldLabel } from "../help/helpStyles";
import { NOTE_MAX, formError, inviteErrorMessage, parseAddresses, type FormError } from "./inviteHelpers";

interface EmailInviteFormProps {
  /** True when the student has no referral link, so there is nothing to email. */
  disabled: boolean;
  /** Called once a send request has been answered, whatever its counts. */
  onSent: (result: SendResult) => void;
}

function Addresses({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) return null;
  return (
    <li className="break-all">
      {label}{" "}
      {values.map((value, i) => (
        <span key={`${i}-${value}`}>
          {i > 0 && ", "}
          <bdi>{value}</bdi>
        </span>
      ))}
    </li>
  );
}

export default function EmailInviteForm({ disabled, onSent }: EmailInviteFormProps) {
  const [emails, setEmails] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<FormError | null>(null);
  const [result, setResult] = useState<SendResult | null>(null);
  const [sending, setSending] = useState(false);
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (disabled || inFlight.current) return;
    setResult(null);
    const invalid = formError(emails);
    setError(invalid);
    if (invalid) return;

    inFlight.current = true;
    setSending(true);
    try {
      const res = await invitesApi.send(parseAddresses(emails), note.trim());
      setResult(res);
      // Anything that might need another try stays in the form.
      if (res.sent > 0 && res.failed === 0) {
        setEmails("");
        setNote("");
      }
      onSent(res);
    } catch (err) {
      setError({ message: inviteErrorMessage(err) });
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  };

  const locked = disabled || sending;

  return (
    <section
      aria-labelledby="invite-email-h"
      className={`${card} flex min-w-0 flex-[1_1_100%] flex-col gap-[14px] p-5 sm:px-6 lg:flex-[1_1_380px]`}
    >
      <h2 id="invite-email-h" className="text-lg font-bold">
        Invite by email
      </h2>
      <form noValidate onSubmit={submit} className="flex flex-col gap-[14px]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="invite-emails" className={fieldLabel}>
            Email addresses{" "}
            <span aria-hidden="true" className="text-[#B91C1C]">
              *
            </span>
          </label>
          <input
            id="invite-emails"
            type="text"
            inputMode="email"
            autoComplete="off"
            required
            value={emails}
            disabled={locked}
            onChange={(e) => {
              setEmails(e.target.value);
              setError(null);
            }}
            placeholder="friend@example.com, classmate@example.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "invite-emails-error invite-emails-hint" : "invite-emails-hint"}
            className={`${fieldInput} h-[46px] ${error ? "!border-[#B91C1C]" : ""}`}
          />
          {error && (
            <span id="invite-emails-error" role="alert" className="break-all text-xs text-[#B91C1C]">
              {error.message}
              {error.address && (
                <>
                  {" "}
                  <bdi>{error.address}</bdi>
                </>
              )}
            </span>
          )}
          <span id="invite-emails-hint" className="text-xs text-[#8A90A8]">
            Separate addresses with commas. Up to 10.
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="invite-note" className={fieldLabel}>
            Personal note <span className="font-normal text-[#5B6178]">(optional)</span>
          </label>
          <textarea
            id="invite-note"
            rows={2}
            value={note}
            disabled={locked}
            onChange={(e) => setNote(clampChars(e.target.value, NOTE_MAX))}
            placeholder="Hey! I use this for past papers and mock tests."
            className={`${fieldInput} resize-y py-[10px]`}
          />
        </div>
        <div>
          <button type="submit" disabled={locked} className={btnPrimary}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {sending ? "Sending…" : "Send invites"}
          </button>
        </div>
      </form>
      <div role="status" aria-live="polite">
        {result && (
          <ul className="flex flex-col gap-1 rounded-xl bg-[#F6F7FB] px-[14px] py-3 text-[13px] leading-normal text-[#0B1035]">
            <li className="font-semibold">
              {result.sent === 0
                ? "No new invites went out."
                : `${result.sent} ${result.sent === 1 ? "invite" : "invites"} sent`}
            </li>
            <Addresses label="Already invited:" values={result.alreadyInvited} />
            <Addresses label="Check these addresses:" values={result.invalid} />
            {result.skipped > 0 && (
              <li>
                {result.skipped} {result.skipped === 1 ? "was" : "were"} skipped.
              </li>
            )}
            {result.failed > 0 && <li>{result.failed} couldn’t be sent. Please try again.</li>}
          </ul>
        )}
      </div>
    </section>
  );
}
