"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { CircleDollarSign } from "lucide-react";
import { coinRewardsApi, type CoinSummary } from "@/services/coinsApi";
import { EARN_TASKS, isDone } from "./earnTasks";

const CHIPS = ["All", "Daily", "One time", "Contribute"] as const;
const BUTTON =
  "mt-auto inline-flex h-[34px] items-center self-end rounded-[9px] border border-[#E4E7F2] px-3.5 text-[13.5px] font-bold text-[#0B1035] hover:bg-[#EEF0F6] disabled:cursor-default disabled:text-[#5B6178] disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";

export default function EarnPanel({
  summary,
  onCheckIn,
  onChanged,
}: {
  summary: CoinSummary;
  onCheckIn: () => void;
  onChanged: () => void;
}) {
  const [chip, setChip] = useState<(typeof CHIPS)[number]>("All");
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { verification, check_in: checkIn } = summary;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      await coinRewardsApi.submitVerification(file);
      setMessage("Your ID is with our team. Coins arrive once it is approved.");
      onChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const tasks = summary.tasks.filter(
    (task) => EARN_TASKS[task.code] && (chip === "All" || EARN_TASKS[task.code].category === chip),
  );

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <h2 className="text-lg font-bold text-[#0B1035]">Earn coins</h2>
          <p className="text-sm text-[#5B6178]">
            Daily tasks reset at midnight. Contribution coins arrive once they are confirmed.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={chip === name}
              onClick={() => setChip(name)}
              className={`h-[34px] rounded-full border px-3.5 text-[13.5px] font-semibold ${
                chip === name ? "border-[#0000FF] bg-[#EEF0FF] text-[#0000FF]" : "border-[#E4E7F2] text-[#5B6178]"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <p role="status" className="rounded-xl bg-[#F8F9FC] p-3 text-sm text-[#0B1035]">{message}</p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="College ID file"
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <ul className="grid gap-3 md:grid-cols-2">
        {tasks.map((task) => {
          const { title, body, category, Icon, cta, href, cap } = EARN_TASKS[task.code];
          const done = isDone(task);
          let button: React.ReactNode;
          if (task.code === "verify") {
            const pending = verification.status === "pending";
            button = (
              <button type="button" className={BUTTON} disabled={done || pending || uploading} onClick={() => fileRef.current?.click()}>
                {done ? "Verified" : pending ? "In review" : uploading ? "Uploading…" : cta}
              </button>
            );
          } else if (!href) {
            button = (
              <button type="button" className={BUTTON} disabled={checkIn.claimed_today} onClick={onCheckIn}>
                {checkIn.claimed_today ? "Checked in" : cta}
              </button>
            );
          } else if (done) {
            button = <button type="button" className={BUTTON} disabled>Done</button>;
          } else {
            button = <Link href={href} className={BUTTON}>{cta}</Link>;
          }
          return (
            <li key={task.code} className="flex gap-3 rounded-xl border border-[#E4E7F2] p-4">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[11px] bg-[#FEF3C7] text-[#B45309]">
                <Icon size={19} aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex items-start justify-between gap-2">
                  <span className="text-[15px] font-bold text-[#0B1035]">{title}</span>
                  <span className="inline-flex flex-none items-center gap-1 text-[13px] font-extrabold text-[#B45309]">
                    <CircleDollarSign size={13} aria-hidden="true" />
                    +{task.coins}
                    <span className="sr-only"> coins</span>
                  </span>
                </span>
                <span className="text-[13px] leading-relaxed text-[#5B6178]">{body}</span>
                {task.code === "verify" && verification.status === "rejected" && (
                  <span className="text-[13px] text-red-700">
                    Not approved{verification.note ? `: ${verification.note}` : "."}
                  </span>
                )}
                {task.limit > 1 && (
                  <progress
                    value={task.progress}
                    max={task.limit}
                    aria-label={`${title}: ${task.progress} of ${task.limit}`}
                    className="h-1.5 w-full accent-[#B45309]"
                  />
                )}
                <span className="text-xs text-[#5B6178]">
                  {cap(task.limit)}
                  {task.limit > 1 && ` · ${task.progress} done`}
                  <span className="sr-only">, {category}</span>
                </span>
                {button}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
