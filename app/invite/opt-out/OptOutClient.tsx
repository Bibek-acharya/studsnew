"use client";

import { useRef, useState } from "react";
import { btnPrimary, card } from "@/components/user/dashboard/help/helpStyles";
import { inviteErrorMessage } from "@/components/user/dashboard/invite/inviteHelpers";
import { invitesApi, InviteError } from "@/services/invitesApi";

type Phase = "idle" | "sending" | "done" | "invalid";

export default function OptOutClient({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>(token ? "idle" : "invalid");
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  // Only ever called from the button: opening the link must change nothing,
  // because mail scanners open links.
  const stop = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPhase("sending");
    setError("");
    try {
      await invitesApi.optOut(token);
      setPhase("done");
    } catch (err) {
      if (err instanceof InviteError && err.code === "invalid_token") {
        setPhase("invalid");
      } else {
        setError(inviteErrorMessage(err));
        setPhase("idle");
      }
    } finally {
      inFlight.current = false;
    }
  };

  const copy =
    phase === "done"
      ? {
          title: "You won’t get any more invite emails",
          body: "We’ve stopped StudSphere invite emails to this address. You can close this page.",
        }
      : phase === "invalid"
        ? {
            title: "This link is invalid or has expired",
            body: "Open the link from your most recent StudSphere invite email and try again.",
          }
        : {
            title: "Stop StudSphere invite emails",
            body: "Press the button below and students won’t be able to send StudSphere invite emails to this address.",
          };

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-[#F6F7FB] px-4 py-12 text-[#0B1035]">
      <div className={`${card} flex w-full max-w-[460px] flex-col items-center gap-4 p-6 text-center sm:p-8`}>
        <div role="status" aria-live="polite" className="flex flex-col gap-2">
          <h1 className="text-[22px] font-bold">{copy.title}</h1>
          <p className="text-[15px] leading-relaxed text-[#5B6178]">{copy.body}</p>
        </div>
        {(phase === "idle" || phase === "sending") && (
          <button type="button" onClick={() => void stop()} disabled={phase === "sending"} className={btnPrimary}>
            {phase === "sending" ? "Stopping…" : "Stop invite emails"}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm text-[#B91C1C]">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
