"use client";

import React, { useState } from "react";
import { CircleDollarSign } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { coinRewardsApi, newIdempotencyKey, type CoinSummary } from "@/services/coinsApi";
import { fmtCoins, formatExpiryDate } from "./useCoinState";

const REWARDS: Record<string, { title: string; body: string }> = {
  mock_pack: { title: "Premium mock test pack", body: "10 full-length tests for your class." },
  paper_bundle: { title: "Past-paper bundle", body: "All NEB past papers since 2075 as one PDF." },
  priority_counselling: { title: "Priority counselling slot", body: "Get a session within 24 hours." },
  notebook: { title: "StudSphere notebook", body: "Delivered inside Nepal." },
};

export default function RedeemPanel({
  summary,
  balance,
  onChanged,
}: {
  summary: CoinSummary;
  balance: number;
  onChanged: () => void;
}) {
  // The key is made when the dialog opens, so a retry cannot charge twice.
  const [picked, setPicked] = useState<{ code: string; price: number; key: string } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsAddress = picked?.code === "notebook";

  const close = () => {
    if (!busy) setPicked(null);
  };

  const confirm = async () => {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      await coinRewardsApi.redeem(picked.code, note.trim(), picked.key);
      setPicked(null);
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We could not redeem that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div>
        <h2 className="text-lg font-bold text-[#0B1035]">Redeem coins</h2>
        <p className="text-sm text-[#5B6178]">Swap coins for extras that help you study. Our team delivers each one.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {summary.rewards.filter(({ code }) => REWARDS[code]).map(({ code, price }) => (
          <article key={code} className="flex flex-col gap-2 rounded-xl border border-[#E4E7F2] p-4">
            <h3 className="text-[15px] font-bold text-[#0B1035]">{REWARDS[code].title}</h3>
            <p className="text-[13px] text-[#5B6178]">{REWARDS[code].body}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1 text-[13px] font-extrabold text-[#B45309]">
                <CircleDollarSign size={13} aria-hidden="true" />
                {price} coins
              </span>
              <button
                type="button"
                disabled={balance < price}
                onClick={() => {
                  setNote("");
                  setError(null);
                  setPicked({ code, price, key: newIdempotencyKey() });
                }}
                className="h-9 rounded-[9px] bg-[#0000FF] px-4 text-[13.5px] font-bold text-white disabled:bg-[#EEF0F6] disabled:text-[#5B6178]"
              >
                {balance < price ? `Need ${fmtCoins(price - balance)} more` : "Redeem"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {summary.redemptions.length > 0 && (
        <ul className="flex flex-col gap-2 border-t border-[#E4E7F2] pt-3">
          {summary.redemptions.map((item) => (
            <li key={item.id} className="flex flex-col gap-0.5 text-[13px] text-[#5B6178]">
              <span className="flex justify-between gap-3">
                <span className="font-bold text-[#0B1035]">{REWARDS[item.reward]?.title ?? item.reward}</span>
                <span>{item.status === "fulfilled" ? "Delivered" : "Waiting for our team"}</span>
              </span>
              <span>{formatExpiryDate(item.created_at)} · {item.cost} coins</span>
              {item.delivery && <span className="break-words">{item.delivery}</span>}
            </li>
          ))}
        </ul>
      )}

      <Modal open={picked !== null} onClose={close} labelledBy="redeem-title" describedBy="redeem-body">
        {picked && (
          <>
            <h2 id="redeem-title" className="text-base font-bold text-gray-900">
              Redeem {REWARDS[picked.code].title}?
            </h2>
            <p id="redeem-body" className="mt-2 text-sm text-gray-600">
              This uses {picked.price} coins. Your balance will be {fmtCoins(balance - picked.price)} coins.
            </p>
            {needsAddress && (
              <label className="mt-3 block text-sm font-semibold text-gray-700">
                Delivery address and phone number
                <textarea
                  value={note}
                  maxLength={500}
                  rows={3}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-200 p-2 text-sm font-normal"
                />
              </label>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={close} disabled={busy} className="rounded-md border border-gray-200 px-4 py-2 text-sm font-bold text-gray-700">
                Not now
              </button>
              <button
                type="button"
                data-modal-initial
                onClick={() => void confirm()}
                disabled={busy || (needsAddress && !note.trim())}
                className="rounded-md bg-[#0000FF] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {busy ? "Redeeming…" : "Confirm"}
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
