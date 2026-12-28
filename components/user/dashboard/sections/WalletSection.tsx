"use client";

/**
 * The coins page: balance card and daily check-in, four tabs (earn, spend,
 * history, how it works), then the lots by expiry.
 *
 * Every figure comes from the server, so no amount is typed in here.
 */
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CircleDollarSign,
  ClipboardList,
  FileText,
  Lock,
  PlayCircle,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/services/AuthContext";
import EarnPanel from "@/components/coins/EarnPanel";
import RedeemPanel from "@/components/coins/RedeemPanel";
import { EARN_TASKS } from "@/components/coins/earnTasks";
import StarterAllowanceCard from "@/components/coins/StarterAllowanceCard";
import TransactionJournal from "@/components/coins/TransactionJournal";
import WalletExpiryStamp from "@/components/coins/WalletExpiryStamp";
import { SPEND_STATUS } from "@/components/coins/spendStatus";
import { daysLeft } from "@/components/coins/expiry";
import { fmtCoins } from "@/components/coins/useCoinState";
import { coinRewardsApi, coinsApi, type CheckInStatus, type CoinBalance, type CoinSummary } from "@/services/coinsApi";
import type { PublicCoinTable } from "@/services/publicCoinTable";

type Phase = "loading" | "ready" | "error";

const TABS = ["Earn coins", "Spend coins", "History", "How it works"] as const;
type Tab = (typeof TABS)[number];

const FILTERS = [
  { id: "all", label: "All" },
  { id: "earned", label: "Earned" },
  { id: "spent", label: "Spent" },
] as const;

const CARD = "rounded-[14px] border border-[#E4E7F2] bg-white p-5 sm:px-6";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";

const SPEND = [
  { key: "study_resource", title: "Study notes", body: "Read and download the whole document.", href: "/user/dashboard/study-notes", Icon: FileText },
  { key: "study_resource", title: "Past questions", body: "Read and download the whole paper.", href: "/user/dashboard/past-questions", Icon: FileText },
  { key: "video", title: "Video lectures", body: "Watch the full lecture series.", href: "/user/dashboard/video-lectures", Icon: PlayCircle },
  { key: "mock_test", title: "Mock tests", body: "Extra mock test attempts.", href: "/user/dashboard/mock-tests", Icon: ClipboardList },
] as const;

export default function WalletSection({ table = null }: { table?: PublicCoinTable | null }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState<CoinBalance | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [tab, setTab] = useState<Tab>("Earn coins");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [summary, setSummary] = useState<CoinSummary | null>(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const readSummary = useCallback(
    () =>
      coinRewardsApi.summary().then(
        (next) => {
          setSummary(next);
          setSummaryFailed(false);
        },
        () => setSummaryFailed(true),
      ),
    [],
  );

  const read = useCallback(
    () =>
      coinsApi.getBalance().then((next) => {
        setBalance(next);
        // null is the error branch, not an empty wallet.
        setPhase(next ? "ready" : "error");
      }),
    [],
  );

  useEffect(() => {
    void read();
    void readSummary();
  }, [read, readSummary]);

  const refresh = () => {
    setPhase("loading");
    void read();
    void readSummary();
  };

  const reload = () => {
    void read();
    void readSummary();
  };

  const checkIn = async () => {
    setClaiming(true);
    setClaimError(null);
    try {
      await coinRewardsApi.checkIn();
      reload();
    } catch {
      setClaimError("We could not check you in. Try again.");
    } finally {
      setClaiming(false);
    }
  };

  // Signed out there is no wallet to read, and zero must never be invented.
  if (!user) return null;

  const allowance = balance?.allowance;
  const chargesNothing = table !== null && !Object.values(table.charges_apply).some(Boolean);

  const summaryMissing = summaryFailed ? (
    <p role="alert" className="text-sm text-red-700">
      We could not load this.{" "}
      <button type="button" onClick={() => void readSummary()} className={`font-bold underline ${FOCUS}`}>Try again</button>
    </p>
  ) : (
    <div className="h-24 animate-pulse rounded-md bg-gray-100" />
  );

  return (
    <div className="flex flex-col gap-[22px]">
      <h1 className="text-2xl font-bold text-[#0B1035]">Coins</h1>

      <div className="flex flex-wrap gap-4">
        {/* Darker than the design's amber so the white text stays readable. */}
        <section
          aria-label="Your balance"
          className="flex flex-[1_1_330px] flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#92400E] to-[#B45309] px-6 py-6 text-white"
        >
          <div className="flex items-center gap-[18px]">
            <span className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-white/20">
              <CircleDollarSign size={30} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm">Your balance</span>
              <span className="text-4xl font-extrabold leading-tight tabular-nums">
                {phase === "ready" && balance ? `${fmtCoins(balance.total_available)} coins` : "—"}
              </span>
              {summary && (
                <span className="text-[13px]">
                  {fmtCoins(summary.earned_total)} earned · {fmtCoins(summary.spent_total)} spent
                </span>
              )}
            </div>
          </div>
          <dl className="m-0 grid grid-cols-3 gap-2.5 border-t border-white/25 pt-3.5">
            {[
              ["Day streak", summary ? String(summary.check_in.streak) : "—"],
              ["Earned this week", summary ? fmtCoins(summary.earned_this_week) : "—"],
              ["Unlocked", summary ? String(summary.unlocked_count) : "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-0.5">
                <dt className="text-[11.5px]">{label}</dt>
                <dd className="m-0 text-[17px] font-extrabold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="checkin-heading" className={`${CARD} flex flex-[2_1_460px] flex-col gap-4`}>
          <h2 id="checkin-heading" className="text-base font-bold text-[#0B1035]">Daily check-in</h2>
          {summary ? <CheckIn status={summary.check_in} busy={claiming} onClaim={() => void checkIn()} /> : summaryMissing}
          {claimError && <p role="alert" className="text-sm text-red-700">{claimError}</p>}
        </section>
      </div>

      <div role="tablist" aria-label="Coins" className="inline-flex flex-wrap gap-1 self-start rounded-xl bg-[#EEF0F6] p-[5px]">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={`h-10 rounded-[9px] px-[18px] text-[15px] font-semibold ${FOCUS} ${
              tab === name ? "bg-white text-[#0000F0] shadow-sm" : "text-[#5B6178]"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === "Earn coins" && (
        <section role="tabpanel" aria-label={tab} className={`${CARD} flex flex-col gap-4`}>
          {summary ? (
            <EarnPanel summary={summary} onCheckIn={() => void checkIn()} onChanged={reload} />
          ) : (
            summaryMissing
          )}
        </section>
      )}

      {tab === "Spend coins" && (
        <div role="tabpanel" aria-label={tab} className="flex flex-wrap items-start gap-4">
          <section className={`${CARD} flex flex-[1_1_440px] flex-col gap-3.5`}>
            <div>
              <h2 className="text-lg font-bold text-[#0B1035]">Unlock study resources</h2>
              <p className="text-sm text-[#5B6178]">Spend coins on the material you need. What you unlock stays unlocked.</p>
            </div>
            {chargesNothing && (
              <p className="rounded-xl bg-[#F8F9FC] p-3 text-xs leading-5 text-[#5B6178]">{SPEND_STATUS}</p>
            )}
            <ul className="flex flex-col gap-2.5">
              {SPEND.map(({ key, title, body, href, Icon }) => (
                <li key={title} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E7F2] px-4 py-3.5">
                  <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-[11px] bg-[#EEF0FF] text-[#0000FF]">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="flex min-w-[160px] flex-1 flex-col gap-0.5">
                    <span className="text-[14.5px] font-bold text-[#0B1035]">{title}</span>
                    <span className="text-[12.5px] text-[#5B6178]">{body}</span>
                  </span>
                  {table && table.charges_apply[key] && (
                    <span className="inline-flex h-[26px] items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 text-[12.5px] font-extrabold text-[#B45309]">
                      <CircleDollarSign size={13} aria-hidden="true" />
                      {table.prices[key]} coins
                    </span>
                  )}
                  <Link href={href} className={`inline-flex h-9 items-center rounded-[9px] bg-[#0000FF] px-4 text-[13.5px] font-bold text-white ${FOCUS}`}>
                    Browse<span className="sr-only"> {title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {allowance?.granted_at && (
            <div className="flex-[1_1_320px]">
              <StarterAllowanceCard allowance={allowance} />
            </div>
          )}
          <section className={`${CARD} flex flex-[1_1_100%] flex-col gap-3.5`}>
            {summary && balance ? (
              <RedeemPanel summary={summary} balance={balance.total_available} onChanged={reload} />
            ) : (
              summaryMissing
            )}
          </section>
        </div>
      )}

      {tab === "History" && (
        <section role="tabpanel" aria-label={tab} className={`${CARD} flex flex-col gap-3.5`}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="min-w-[160px] flex-1 text-lg font-bold text-[#0B1035]">Coin history</h2>
            <div className="flex gap-2">
              {FILTERS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={`h-[34px] rounded-full border px-3.5 text-[13.5px] font-semibold ${FOCUS} ${
                    filter === id ? "border-[#0000FF] bg-[#EEF0FF] text-[#0000FF]" : "border-[#E4E7F2] text-[#5B6178]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <TransactionJournal filter={filter} />
        </section>
      )}

      {tab === "How it works" && (
        <section role="tabpanel" aria-label={tab} className={`${CARD} flex flex-col gap-4`}>
          <h2 className="text-lg font-bold text-[#0B1035]">How coins work</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {[
              { title: "Earn", body: "Check in daily, finish your profile, upload notes, post on the campus feed, review your college or invite a friend.", Icon: Plus, tone: "bg-[#FEF3C7] text-[#B45309]" },
              { title: "Unlock", body: "Spend coins on notes, past papers, video lectures and extra mock test attempts.", Icon: Lock, tone: "bg-[#EEF0FF] text-[#0000FF]" },
              {
                title: "Keep",
                body: `Anything you unlock stays yours. ${
                  table?.expiry.earned_days ? `Earned coins last ${table.expiry.earned_days} days.` : "Each balance above shows when it expires."
                }`,
                Icon: Wallet,
                tone: "bg-[#E7F6EC] text-[#15803D]",
              },
            ].map(({ title, body, Icon, tone }) => (
              <li key={title} className="flex flex-col gap-2 rounded-xl border border-[#E4E7F2] p-4">
                <span className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${tone}`}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="text-[15px] font-bold text-[#0B1035]">{title}</span>
                <span className="text-[13px] leading-relaxed text-[#5B6178]">{body}</span>
              </li>
            ))}
          </ul>
          {summary && (
            <table className="w-full text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E4E7F2] text-[#5B6178]">
                  <th scope="col" className="py-2 font-semibold">How you earn</th>
                  <th scope="col" className="py-2 font-semibold">Coins</th>
                  <th scope="col" className="py-2 font-semibold">Limit</th>
                </tr>
              </thead>
              <tbody>
                {summary.tasks.filter((task) => EARN_TASKS[task.code]).map((task) => (
                  <tr key={task.code} className="border-b border-[#E4E7F2] last:border-b-0">
                    <td className="py-2 text-[#0B1035]">{EARN_TASKS[task.code].title}</td>
                    <td className="py-2 font-bold tabular-nums text-[#B45309]">{task.coins}</td>
                    <td className="py-2 text-[#5B6178]">{EARN_TASKS[task.code].cap(task.limit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <section aria-labelledby="wallet-balance-heading" className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="wallet-balance-heading" className="text-base font-bold text-[#0B1035]">
            Balance by expiry
          </h2>
          {phase === "ready" && (
            <button type="button" onClick={refresh} aria-label="Refresh your coin balance" className={`rounded-md p-1.5 text-[#5B6178] hover:bg-[#EEF0F6] ${FOCUS}`}>
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        {phase === "loading" && (
          <ul className="mt-4 space-y-2">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} data-testid="wallet-lot-skeleton" className="h-11 animate-pulse rounded-md bg-gray-100" />
            ))}
          </ul>
        )}
        {phase === "error" && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-4" role="alert">
            <p className="text-sm font-semibold text-red-700">We could not read your coin balance.</p>
            <p className="mt-1 text-sm text-red-700">Nothing has changed on your account. Try again.</p>
            <button type="button" onClick={refresh} className={`mt-3 inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 ${FOCUS}`}>
              <RefreshCw size={13} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}
        {phase === "ready" && balance && <Ledger balance={balance} />}
      </section>
    </div>
  );
}

function CheckIn({ status, busy, onClaim }: { status: CheckInStatus; busy: boolean; onClaim: () => void }) {
  const claimed = status.claimed_today;
  const next = claimed ? status.day : status.day + 1;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 min-w-[200px] flex-1 text-sm text-[#5B6178]">
          {claimed
            ? `Checked in today. Day ${next} of 7 — come back tomorrow to keep the streak.`
            : `Day ${next} of 7. Claim ${status.coins} coins now${next === 7 ? `, plus the ${status.bonus}-coin streak bonus` : ""}.`}
        </p>
        <button
          type="button"
          onClick={onClaim}
          disabled={claimed || busy}
          className={`h-10 rounded-[9px] bg-[#0000FF] px-5 text-sm font-bold text-white disabled:bg-[#EEF0F6] disabled:text-[#5B6178] ${FOCUS}`}
        >
          {claimed ? "Checked in" : busy ? "Checking in…" : "Check in"}
        </button>
      </div>
      <ol className="m-0 grid grid-cols-7 gap-1.5 p-0">
        {Array.from({ length: 7 }, (_, index) => {
          const day = index + 1;
          const done = day <= status.day;
          const today = day === next;
          return (
            <li
              key={day}
              className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-xs ${
                done ? "border-[#B45309] bg-[#FEF3C7] text-[#92400E]" : today ? "border-[#0000FF] text-[#0000FF]" : "border-[#E4E7F2] text-[#5B6178]"
              }`}
            >
              <span>{today && !claimed ? "Today" : `Day ${day}`}</span>
              <span className="font-extrabold tabular-nums">{status.coins + (day === 7 ? status.bonus : 0)}</span>
              {done && <span className="sr-only">claimed</span>}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/**
 * The lots.
 *
 * Sorted the way the backend sorted them: `spend_order` is already FEFO and the
 * buckets arrive in that order too (`sortBucketsFEFO`, unlock_api.go), so this
 * renders the order it was given and never re-sorts. Sorting client-side would
 * be a second implementation of FEFO, and the ledger's whole job is to teach
 * FEFO by being in the order the money actually leaves in.
 *
 * **Expired lots are not rendered, and never as a tombstone.** 06 §2.3: no
 * struck-through rows, no greyed-out ghosts. A ledger of what you lost is a
 * scold, and the figure has already left the total. The backend also excludes
 * them from the open-lot query, so an expired lot does not arrive here at all —
 * which means "silently passing" is handled at the query, not by this component.
 *
 * **The total is `aria-live="polite"`** (06 §11.5) so a spend is announced. It is
 * the only live region on the page: a live region per ledger row would read the
 * whole table on every refresh.
 */
function Ledger({ balance }: { balance: CoinBalance }) {
  const lots = balance.buckets ?? [];
  const total = Math.max(0, Number(balance.total_available) || 0);
  const reserved = Math.max(0, Number(balance.total_reserved) || 0);

  // Held coins are shown as their own line and never folded into the total.
  // 06 §1.7: a pending hold is "held until a date", never a loss and never part
  // of the balance. §2.4 makes `total_reserved` this figure precisely so the
  // two cannot disagree.
  const heldShown = reserved > 0;

  if (lots.length === 0 && !heldShown) {
    return (
      <div className="mt-4">
        <p
          className="text-lg font-bold tabular-nums text-gray-900"
          aria-live="polite"
          aria-atomic="true"
        >
          0
          <span className="ml-2 text-sm font-semibold text-gray-500">
            coins
          </span>
        </p>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          You have no coins yet. Complete your profile, invite a friend, or
          upload a study resource to start.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <p
        className="text-lg font-bold tabular-nums text-gray-900"
        aria-live="polite"
        aria-atomic="true"
      >
        {fmtCoins(total)}
        <span className="ml-2 text-sm font-semibold text-gray-500">coins</span>
      </p>

      <ul className="mt-4">
        {lots.map((lot) => {
          const amount = Math.max(0, Number(lot.balance) || 0);
          const days = daysLeft(lot.expires_at);
          return (
            <li
              key={lot.bucket}
              className="flex items-center justify-between gap-3 border-b border-gray-100 py-2.5 last:border-b-0"
            >
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <span className="font-bold tabular-nums text-gray-900">
                  {fmtCoins(amount)}
                </span>
                <CircleDollarSign size={13} className="text-gray-400" aria-hidden="true" />
                <span className="sr-only">coins</span>
                {/*
                  The bucket name as a bucket name. "from your profile" and
                  "from referrals" are 06 §10's strings, but a bucket on the
                  balance endpoint is `FREE`/`EARNED` — a ledger category, not a
                  source. Mapping EARNED onto "from your profile" would be a lie
                  for a student whose coins came from an upload, so the source is
                  read from the transaction history instead, where the server
                  writes the real reason. The bucket is a fact and is shown as one.
                */}
                <span className="truncate text-gray-500">
                  {lot.bucket === "EARNED" ? "earned" : lot.bucket === "FREE" ? "included with your account" : lot.bucket.toLowerCase()}
                </span>
                {typeof lot.lot_count === "number" && lot.lot_count > 1 && (
                  <span className="shrink-0 text-xs text-gray-500">
                    across {lot.lot_count} lots
                  </span>
                )}
              </span>
              <span className="shrink-0 text-xs">
                <WalletExpiryStamp expiresAt={lot.expires_at} />
                {/* The band boundary is stated as words, not implied by colour.
                    A student inside the window should not have to know that
                    amber means "seven days" to know they have seven days. */}
                {days === 7 && (
                  <span className="sr-only">
                    This is the last week before it expires.
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {heldShown && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-md bg-amber-50 p-3 ring-1 ring-amber-200">
          <span className="text-sm text-amber-700">
            <span className="font-bold tabular-nums">{fmtCoins(reserved)}</span>{" "}
            coins held for invites
          </span>
          <span className="shrink-0 text-xs font-semibold text-amber-700">
            Added after we confirm
          </span>
        </div>
      )}

      {/*
        06 §2.3's one footnote. Not a policy link, not a terms page: "we spend the
        coins that expire soonest first" is the only sentence that makes the
        order above legible, and it is the sentence that stops a student reading
        the ledger as arbitrary.
      */}
      <p className="mt-4 border-t border-gray-100 pt-3 text-xs leading-5 text-gray-500">
        We spend the coins that expire soonest first, so nothing is wasted.
      </p>
    </div>
  );
}