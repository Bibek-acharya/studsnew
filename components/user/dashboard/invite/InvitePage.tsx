"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { SPEND_STATUS } from "@/components/coins/spendStatus";
import { coinsApi, type ReferralSummary } from "@/services/coinsApi";
import { invitesApi, InviteError, type EmailInvite, type SendResult } from "@/services/invitesApi";
import DialogShell from "../help/DialogShell";
import RetryError from "../help/RetryError";
import { btnGhost } from "../help/helpStyles";
import InviteHero from "./InviteHero";
import ShareCard from "./ShareCard";
import EmailInviteForm from "./EmailInviteForm";
import InvitesList from "./InvitesList";
import { inviteErrorMessage, tileCounts } from "./inviteHelpers";

const btnDanger =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#B91C1C] px-[18px] text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

type ToastState = { message: string; type: "success" | "error" };

/** The invite changed under us (joined, expired, cancelled elsewhere): the row is out of date. */
const isGone = (error: unknown) =>
  error instanceof InviteError && ["not_found", "not_pending", "expired"].includes(error.code);

export default function InvitePage() {
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryKey, setSummaryKey] = useState(0);

  const [invites, setInvites] = useState<EmailInvite[] | null>(null);
  const [invitesLoading, setInvitesLoading] = useState(true);
  const [invitesKey, setInvitesKey] = useState(0);

  const [cancelTarget, setCancelTarget] = useState<EmailInvite | null>(null);

  // The ref is the guard (a double click sends one request); the state disables the buttons.
  const inFlight = useRef<Set<number>>(new Set());
  const [busy, setBusy] = useState<ReadonlySet<number>>(new Set());

  const [toast, setToast] = useState<ToastState>({ message: "", type: "success" });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    // Resolves to null on failure; it does not reject.
    void coinsApi.getReferralSummary().then((value) => {
      if (!alive) return;
      setSummary(value);
      setSummaryLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [summaryKey]);

  // Bumping the key re-reads the list. A failed re-read keeps the rows already shown.
  useEffect(() => {
    let alive = true;
    invitesApi
      .list()
      .then((list) => alive && setInvites(list))
      .catch(() => {})
      .finally(() => alive && setInvitesLoading(false));
    return () => {
      alive = false;
    };
  }, [invitesKey]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (message: string, type: ToastState["type"] = "success") => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  };

  const refreshInvites = useCallback(() => setInvitesKey((k) => k + 1), []);

  const retryInvites = () => {
    setInvitesLoading(true);
    refreshInvites();
  };

  const retrySummary = () => {
    setSummaryLoading(true);
    setSummaryKey((k) => k + 1);
  };

  /** Runs one mutation per invite at a time. */
  const withInvite = async (id: number, task: () => Promise<void>) => {
    if (inFlight.current.has(id)) return;
    inFlight.current.add(id);
    setBusy(new Set(inFlight.current));
    try {
      await task();
    } finally {
      inFlight.current.delete(id);
      setBusy(new Set(inFlight.current));
    }
  };

  const onSent = (result: SendResult) => {
    if (result.sent > 0) showToast(result.sent === 1 ? "Invite sent" : `${result.sent} invites sent`);
    refreshInvites();
  };

  const resend = (invite: EmailInvite) =>
    void withInvite(invite.id, async () => {
      if (!invite.canResend) return;
      try {
        const updated = await invitesApi.resend(invite.id);
        setInvites((rows) => rows && rows.map((r) => (r.id === updated.id ? updated : r)));
        showToast("Invite sent again");
      } catch (error) {
        showToast(inviteErrorMessage(error), "error");
      }
      refreshInvites();
    });

  const confirmCancel = () => {
    const invite = cancelTarget;
    if (!invite) return;
    void withInvite(invite.id, async () => {
      try {
        await invitesApi.cancel(invite.id);
        setInvites((rows) => rows && rows.filter((r) => r.id !== invite.id));
        setCancelTarget(null);
        showToast("Invite cancelled");
      } catch (error) {
        if (isGone(error)) setCancelTarget(null);
        showToast(inviteErrorMessage(error), "error");
      }
      refreshInvites();
    });
  };

  const counts = tileCounts(invites, summary?.referrals ?? []);
  const cancelling = cancelTarget !== null && busy.has(cancelTarget.id);

  return (
    <div className="text-[#0B1035]">
      <div className="mb-6 flex flex-col justify-between sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-gray-800">Invite a Friend</h1>
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-500 sm:mt-0">
          <span>Dashboard</span>
          <span>-</span>
          <span className="font-medium text-gray-800">Invite a Friend</span>
        </div>
      </div>

      {summaryLoading ? (
        <div data-testid="referral-skeleton" aria-busy="true" className="flex flex-col gap-[22px]">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-[14px]" />
          <Skeleton className="h-48 w-full rounded-[14px]" />
        </div>
      ) : !summary ? (
        <RetryError message="We couldn’t load your invite details." onRetry={retrySummary} />
      ) : (
        <div className="flex flex-col gap-[22px]">
          <InviteHero
            summary={summary}
            sent={counts.sent}
            sentLoading={invites === null && invitesLoading}
            joined={counts.joined}
          />
          <div className="flex flex-wrap items-start gap-5">
            <ShareCard code={summary.referral_code} link={summary.referral_link} />
            <EmailInviteForm disabled={!summary.referral_link} onSent={onSent} />
          </div>
          <InvitesList
            invites={invites}
            loading={invitesLoading}
            onRetry={retryInvites}
            referrals={summary.referrals}
            busy={busy}
            onResend={resend}
            onCancel={setCancelTarget}
          />
          <p className="flex items-start gap-2 text-xs leading-5 text-[#5B6178]">
            <Info className="mt-0.5 h-[13px] w-[13px] shrink-0" aria-hidden="true" />
            <span>{SPEND_STATUS}</span>
          </p>
        </div>
      )}

      {cancelTarget && (
        <DialogShell
          titleId="invite-cancel-title"
          title={
            <h2 id="invite-cancel-title" className="text-lg font-bold">
              Cancel this invite?
            </h2>
          }
          onClose={() => setCancelTarget(null)}
          initialFocusRef={keepRef}
          locked={cancelling}
          footer={
            <>
              <button
                ref={keepRef}
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
                className={btnGhost}
              >
                Keep invite
              </button>
              <button type="button" onClick={confirmCancel} disabled={cancelling} className={btnDanger}>
                {cancelling ? "Cancelling…" : "Cancel invite"}
              </button>
            </>
          }
        >
          <p className="text-[15px] leading-relaxed text-[#5B6178]">
            The invite to <bdi className="break-all font-semibold text-[#0B1035]">{cancelTarget.email}</bdi> will
            be removed from your list. The email that was already sent can’t be recalled.
          </p>
        </DialogShell>
      )}

      <div role="status" aria-live="polite">
        <Toast message={toast.message} type={toast.type} />
      </div>
    </div>
  );
}
