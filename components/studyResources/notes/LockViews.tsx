"use client";

/** The design board's lock system: page rail, preview strip, locked page,
 *  unlock panel, coins pop-up and toast. */
import Link from "next/link";
import React, { useEffect, useRef } from "react";
import {
  Check,
  ChevronRight,
  CircleDollarSign,
  CloudUpload,
  Lock,
  Plus,
  Wallet,
  X,
} from "lucide-react";
import type { InsufficientCoinsData } from "@/services/coinsApi";

export const COIN_CENTRE_HREF = "/user/dashboard/coins";

export function PageRail({
  total,
  freePages,
  locked,
  page,
  onSelect,
}: {
  total: number;
  freePages: number;
  locked: boolean;
  page: number;
  onSelect: (page: number) => void;
}) {
  const navRef = useRef<HTMLElement>(null);
  // Follows the reader as they scroll the document.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "nearest" });
  }, [page]);
  return (
    <nav
      ref={navRef}
      aria-label="Pages"
      className="hidden w-[170px] flex-none flex-col items-center gap-3.5 overflow-y-auto border-r border-[#E4E7F2] bg-[#F4F5FA] pb-[26px] pt-4 sm:flex"
    >
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const lk = locked && n > freePages;
        const on = n === page;
        return (
          <button
            key={n}
            type="button"
            aria-label={lk ? `Page ${n}, locked` : `Page ${n}`}
            aria-current={on ? "page" : undefined}
            onClick={() => onSelect(n)}
            className="flex flex-col items-center gap-1.5 border-0 bg-transparent p-0"
          >
            <span
              className="relative block h-[150px] w-[106px] overflow-hidden rounded-[3px] border-2 bg-white shadow-[0_2px_6px_rgba(11,16,53,0.1)]"
              style={{ borderColor: on ? "#5B8DEF" : "rgba(255,255,255,.16)" }}
            >
              <span className="absolute left-2.5 right-2.5 top-3 h-[7px] rounded-sm" style={{ background: n === 1 ? "#0000FF" : "#C9CEE0" }} />
              <span className="absolute left-2.5 right-[26px] top-6 h-[5px] rounded-sm bg-[#D7DAE6]" />
              <span className="absolute bottom-3 left-2.5 right-2.5 top-[38px] bg-[repeating-linear-gradient(#E6E8F1_0_3px,#fff_3px_9px)]" />
              {lk && (
                <span className="absolute inset-0 flex items-center justify-center bg-[#F6F7FB]/[.82] text-[#8A90A8]">
                  <Lock size={22} aria-hidden="true" />
                </span>
              )}
            </span>
            <span className={`text-xs ${on ? "font-bold text-[#0B1035]" : "font-medium text-[#5B6178]"}`}>{n}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function PreviewStrip({
  freePages,
  total,
  cost,
  coins,
}: {
  freePages: number;
  total: number;
  cost: string;
  coins: number | null;
}) {
  const link = "inline-flex h-[27px] flex-none items-center text-[12.5px] font-bold text-[#0000FF] no-underline";
  return (
    <div className="flex flex-none flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#DDE1F5] bg-[#F2F3FF] px-5 py-[9px]">
      <Lock size={15} className="flex-none text-[#0000FF]" aria-hidden="true" />
      <span className="min-w-[200px] flex-1 text-[13px] leading-normal text-[#2E3450]">
        Preview — the first <strong className="text-[#0B1035]">{freePages}</strong> of {total} pages are free.
        Unlock the rest for <strong className="text-[#0B1035]">{cost}</strong>.
      </span>
      {coins !== null && (
        <Link href={COIN_CENTRE_HREF} title="Open your coin centre" className={`${link} gap-1.5 rounded-full bg-[#ECEEFF] px-[11px]`}>
          <CircleDollarSign size={13} aria-hidden="true" />
          {coins} coins
        </Link>
      )}
      <Link href={COIN_CENTRE_HREF} className={`${link} gap-[5px]`}>
        How to earn coins
        <ChevronRight size={13} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function LockedPage({
  page,
  freePages,
  cost,
  note,
  zoom,
  onUnlock,
}: {
  page: number;
  freePages: number;
  cost: string;
  note: string;
  zoom: number;
  onUnlock: () => void;
}) {
  return (
    <div data-page={page} className="flex w-full flex-col items-center px-7 pt-7">
      <article
        className="box-border flex min-h-[877px] w-[620px] max-w-full flex-none flex-col rounded bg-white px-[60px] py-14 shadow-[0_4px_18px_rgba(11,16,53,0.12)]"
        style={{ zoom: zoom / 100 }}
      >
        <div className="flex min-h-[560px] flex-1 flex-col items-center justify-center gap-3.5 text-center text-[#5B6178]">
          <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#ECEEFF] text-[#0000FF]">
            <Lock size={34} aria-hidden="true" />
          </span>
          <h3 className="m-0 text-xl font-bold text-[#0B1035]">Page {page} is locked</h3>
          <p className="m-0 max-w-[330px] text-sm leading-normal">
            The first {freePages} pages are free to read. Unlock the document with coins to see the rest.
          </p>
          <button type="button" onClick={onUnlock} className="h-[46px] rounded-full border-0 bg-[#0000FF] px-[22px] text-[15px] font-semibold text-white">
            Unlock for {cost}
          </button>
          <span className="text-[13px]">{note}</span>
        </div>
      </article>
    </div>
  );
}

export function UnlockPanel({
  total,
  cost,
  note,
  onUnlock,
  onUpload,
}: {
  total: number | null;
  cost: string;
  note: string;
  onUnlock: () => void;
  onUpload?: () => void;
}) {
  const pill =
    "inline-flex h-8 items-center gap-[7px] rounded-full border border-white/55 bg-transparent px-[13px] text-[12.5px] font-semibold text-white no-underline";
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] flex flex-col items-center sm:left-[170px]">
      <div className="h-24 w-full flex-none bg-[linear-gradient(to_bottom,rgba(233,235,243,0),#E9EBF3_76%)]" />
      <div className="pointer-events-auto mb-[18px] box-border flex w-[560px] max-w-[calc(100%-32px)] flex-none flex-col gap-3 rounded-[14px] bg-[#0000FF] px-[18px] py-4 text-white shadow-[0_14px_34px_rgba(11,16,53,0.24)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] bg-white/[.16]">
            <Lock size={17} aria-hidden="true" />
          </span>
          <span className="flex min-w-[160px] flex-1 flex-col gap-0.5">
            <strong className="text-base font-bold leading-tight">This is a preview</strong>
            <span className="text-[12.5px] text-[#DDE0FF]">
              Go Premium and unlock all {total ? `${total} ` : ""}pages
            </span>
          </span>
          <span className="flex flex-none flex-col items-end gap-[3px]">
            <button type="button" onClick={onUnlock} className="inline-flex h-10 items-center gap-[7px] rounded-xl border-0 bg-[#FFC53D] px-[18px] text-sm font-bold text-[#4A3000]">
              <Lock size={15} aria-hidden="true" />
              Unlock for {cost}
            </button>
            <span className="text-[11.5px] text-[#DDE0FF]">{note}</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[12.5px] text-[#EDEEFF]">
          {["Access to all documents", "Unlimited downloads", "Read without ads"].map((perk) => (
            <span key={perk} className="inline-flex items-center gap-[7px]">
              <Check size={14} aria-hidden="true" />
              {perk}
            </span>
          ))}
        </div>
        <div className="h-px bg-white/[.22]" />
        <div className="flex flex-wrap items-center gap-2.5">
          {onUpload && (
            <button type="button" onClick={onUpload} className={pill}>
              <CloudUpload size={14} aria-hidden="true" />
              Upload to unlock
            </button>
          )}
          <Link href={COIN_CENTRE_HREF} className={pill}>
            <CircleDollarSign size={14} aria-hidden="true" />
            How to earn coins?
          </Link>
          <span className="min-w-1 flex-1" />
          <Link href={COIN_CENTRE_HREF} className="inline-flex items-center gap-[5px] text-[12.5px] font-bold text-white/[.92] no-underline">
            Coin centre
            <ChevronRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

const CARDS = [
  { title: "Earn", body: "Check in, finish your profile, upload notes, post on the feed or invite a friend.", Icon: Plus, tone: "bg-[#FEF3C7] text-[#B45309]" },
  { title: "Unlock", body: "Spend coins on notes, papers, video series and extra mock attempts.", Icon: Lock, tone: "bg-[#ECEEFF] text-[#0000FF]" },
  { title: "Keep", body: "Unlocked material stays yours, and coins never expire.", Icon: Wallet, tone: "bg-[#E7F6EC] text-[#15803D]" },
];

/** Shown when a balance is short. The ways listed are the server's own: the
 *  board's sample list names rewards this economy does not pay. */
export function CoinsModal({
  data,
  onClose,
}: {
  data: InsufficientCoinsData;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[190] flex items-center justify-center bg-[#0B1035]/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coins-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100vh-32px)] w-full max-w-[560px] flex-col overflow-y-auto rounded-[20px] bg-white shadow-[0_30px_80px_rgba(11,16,53,0.35)]"
      >
        <div className="flex items-center gap-3 px-[22px] pt-5">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#ECEEFF] text-[#0000FF]">
            <CircleDollarSign size={20} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <h3 id="coins-modal-title" className="m-0 text-lg font-bold text-[#0B1035]">Coins on StudSphere</h3>
            <span className="text-[13px] text-[#5B6178]">Earn them free, spend them on study material.</span>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border-0 bg-transparent text-[#5B6178]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-[22px] pb-[22px] pt-3.5">
          <div className="flex items-center gap-3.5 rounded-[14px] bg-[linear-gradient(135deg,#B45309,#F59E0B)] px-[18px] py-4 text-white">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/[.22]">
              <CircleDollarSign size={22} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="text-[12.5px] opacity-90">Your balance</span>
              <span className="text-[26px] font-extrabold leading-tight">{data.available} coins</span>
            </div>
            <Link href={COIN_CENTRE_HREF} className="inline-flex h-[38px] flex-none items-center rounded-[9px] bg-white px-[15px] text-[13.5px] font-bold text-[#B45309] no-underline">
              Coin centre
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {CARDS.map(({ title, body, Icon, tone }) => (
              <div key={title} className="box-border flex min-w-0 flex-[1_1_150px] flex-col gap-[7px] rounded-xl border border-[#E4E7F2] p-[13px]">
                <span className={`flex h-8 w-8 items-center justify-center rounded-[9px] ${tone}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="text-[13.5px] font-bold text-[#0B1035]">{title}</span>
                <span className="text-[12.5px] leading-normal text-[#5B6178]">{body}</span>
              </div>
            ))}
          </div>
          {data.ways_to_earn.length > 0 && (
            <div className="flex flex-col gap-[9px]">
              <div className="flex items-baseline gap-2">
                <span className="flex-1 text-[15px] font-bold text-[#0B1035]">Ways to earn</span>
                <span className="text-[12.5px] text-[#5B6178]">Tracked in your dashboard</span>
              </div>
              {data.ways_to_earn.map((way, i) => (
                <div key={way.code} className="flex items-center gap-3 rounded-xl border border-[#E4E7F2] px-[13px] py-[11px]">
                  <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] bg-[#ECEEFF] text-sm font-bold text-[#0000FF]">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-[#0B1035]">{way.label}</span>
                  <span className="flex-none text-sm font-bold text-[#B45309]">+{way.potential}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UnlockToast({
  title,
  sub,
  failed,
  onClose,
}: {
  title: string;
  sub: string;
  failed?: boolean;
  onClose: () => void;
}) {
  return (
    <div role="status" className="fixed bottom-7 left-1/2 z-[200] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-[14px] bg-[#0B1035] py-3.5 pl-[18px] pr-4 text-white shadow-[0_18px_44px_rgba(11,16,53,0.4)]">
      <span className={`flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full ${failed ? "bg-[#DC2626]" : "bg-[#15803D]"}`}>
        {failed ? <X size={18} aria-hidden="true" /> : <Check size={20} aria-hidden="true" />}
      </span>
      <span className="flex flex-col">
        <span className="text-[15px] font-bold">{title}</span>
        <span className="text-[13px] text-[#C9CEFF]">{sub}</span>
      </span>
      <button type="button" aria-label="Dismiss" onClick={onClose} className="ml-1 flex h-8 w-8 flex-none items-center justify-center rounded-lg border-0 bg-transparent text-[#C9CEFF]">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
