"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { SummaryReferral } from "@/services/coinsApi";
import type { EmailInvite } from "@/services/invitesApi";
import RetryError from "../help/RetryError";
import { btnGhost, card } from "../help/helpStyles";
import { invitedLabel, joinedLabel, joinedRows, pendingInvites, stateLabel } from "./inviteHelpers";

interface InvitesListProps {
  /** null until a read has succeeded. */
  invites: EmailInvite[] | null;
  loading: boolean;
  onRetry: () => void;
  referrals: SummaryReferral[];
  /** Ids of invites with a resend or cancel in flight. */
  busy: ReadonlySet<number>;
  onResend: (invite: EmailInvite) => void;
  onCancel: (invite: EmailInvite) => void;
}

const TABS = ["pending", "joined"] as const;

const BADGE = {
  green: "bg-[#E7F6EC] text-[#15803D]",
  amber: "bg-[#FEF3C7] text-[#92400E]",
  gray: "bg-[#F1F2F6] text-[#5B6178]",
};

function Row({
  initials,
  label,
  sub,
  children,
}: {
  initials: string;
  label: string;
  sub: string;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-[14px] gap-y-2 border-b border-[#EEF0F6] py-3 last:border-b-0">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] text-[13px] font-bold text-[#0000F0]"
      >
        {initials}
      </span>
      <span className="flex min-w-0 flex-[1_1_160px] flex-col">
        <span className="break-all text-[15px] font-semibold">
          <bdi>{label}</bdi>
        </span>
        <span className="text-[13px] text-[#5B6178]">{sub}</span>
      </span>
      {children}
    </li>
  );
}

function Badge({ tone, children }: { tone: keyof typeof BADGE; children: ReactNode }) {
  return <span className={`rounded-full px-[10px] py-1 text-xs font-bold ${BADGE[tone]}`}>{children}</span>;
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-[14px] px-6 py-12 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
        <UserPlus className="h-10 w-10" aria-hidden="true" />
      </span>
      <h3 className="text-[21px] font-bold">{title}</h3>
      <p className="max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">{body}</p>
    </div>
  );
}

const initialsOf = (email: string) => email.slice(0, 2).toUpperCase();

export default function InvitesList({
  invites,
  loading,
  onRetry,
  referrals,
  busy,
  onResend,
  onCancel,
}: InvitesListProps) {
  const [tab, setTab] = useState<0 | 1>(0);
  const [now] = useState(() => new Date());
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const pending = invites ? pendingInvites(invites) : [];
  const joined = joinedRows(invites, referrals);
  const labels = [invites ? `Pending (${pending.length})` : "Pending", `Joined (${joined.length})`];

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tab === 0 ? 1 : 0;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  let body: ReactNode;
  if (tab === 1) {
    body =
      joined.length === 0 ? (
        <Empty
          title="No friends have joined yet"
          body="When someone signs up with your link, they show up here."
        />
      ) : (
        <ul>
          {joined.map((row) => {
            const state = stateLabel(row.referral.state, row.referral.awardedCoins);
            return (
              <Row
                key={row.id}
                initials={row.matched ? initialsOf(row.label) : "AF"}
                label={row.label}
                sub={joinedLabel(row.referral.referredAt, now)}
              >
                <Badge tone={state.tone}>{state.label}</Badge>
              </Row>
            );
          })}
        </ul>
      );
  } else if (invites === null) {
    body = loading ? (
      <div aria-busy="true" aria-label="Loading invites" className="flex flex-col gap-3 py-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-center gap-[14px]">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <RetryError message="We couldn’t load your invites." onRetry={onRetry} />
    );
  } else if (pending.length === 0) {
    body = <Empty title="No pending invites" body="Invite friends by email above, or share your link." />;
  } else {
    body = (
      <ul>
        {pending.map((invite) => (
          <Row
            key={invite.id}
            initials={initialsOf(invite.email)}
            label={invite.email}
            sub={invitedLabel(invite.createdAt, now)}
          >
            {invite.status === "expired" ? (
              <Badge tone="gray">Expired</Badge>
            ) : (
              <>
                <Badge tone="amber">Pending</Badge>
                <span className="flex gap-2">
                  <button
                    type="button"
                    disabled={!invite.canResend || busy.has(invite.id)}
                    title={invite.canResend ? undefined : "This invite can’t be resent right now."}
                    onClick={() => onResend(invite)}
                    className={`${btnGhost} !h-9`}
                  >
                    Resend
                  </button>
                  <button
                    type="button"
                    disabled={busy.has(invite.id)}
                    onClick={() => onCancel(invite)}
                    className={`${btnGhost} !h-9 !text-[#B91C1C]`}
                  >
                    Cancel
                  </button>
                </span>
              </>
            )}
          </Row>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="invite-list-h" className={`${card} flex flex-col gap-[14px] p-5 sm:px-6`}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="invite-list-h" className="flex-1 text-lg font-bold">
          Your invites
        </h2>
        <div
          role="tablist"
          aria-label="Invite status"
          className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EEF0F6] p-[5px]"
        >
          {TABS.map((key, i) => {
            const on = tab === i;
            return (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`invite-tab-${key}`}
                aria-selected={on}
                aria-controls="invite-list-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(i as 0 | 1)}
                onKeyDown={onTabKey}
                className={`h-10 rounded-[9px] px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] sm:px-[18px] sm:text-[15px] ${
                  on ? "bg-white text-[#0000F0] shadow-[0_1px_3px_rgba(11,16,53,0.1)]" : "text-[#5B6178]"
                }`}
              >
                {labels[i]}
              </button>
            );
          })}
        </div>
      </div>
      <div id="invite-list-panel" role="tabpanel" aria-labelledby={`invite-tab-${TABS[tab]}`}>
        {body}
      </div>
    </section>
  );
}
