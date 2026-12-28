"use client";

/**
 * The two coin queues a person has to work: college IDs waiting for review and
 * redeemed rewards waiting to be delivered.
 */
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const ADMIN = "/api/v1/admin/coins";

interface Student {
  name: string;
  email: string;
}

interface Verification {
  id: number;
  file_name: string;
  submitted_at: string;
  student: Student;
}

interface PendingRedemption {
  id: number;
  title: string;
  cost: number;
  note: string;
  created_at: string;
  student: Student;
}

const list = async <T,>(path: string) => (await apiRequest<{ data: T[] }>(`${ADMIN}${path}`)).data ?? [];
const post = (path: string, body: unknown) =>
  apiRequest<unknown>(`${ADMIN}${path}`, { method: "POST", body: JSON.stringify(body) });

async function openFile(id: number) {
  const res = await fetch(`${API_BASE_URL}${ADMIN}/verifications/${id}/file`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("superadmin_token") ?? ""}` },
    credentials: "include",
  });
  if (!res.ok) throw new Error("Could not load the file.");
  const url = URL.createObjectURL(await res.blob());
  // No "noopener": it makes window.open return null even when the tab opened.
  if (window.open(url, "_blank") === null) {
    throw new Error("The browser blocked the new tab. Allow pop-ups and try again.");
  }
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}

const BUTTON = "rounded-md border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50";

export default function CoinRequestsSection() {
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [redemptions, setRedemptions] = useState<PendingRedemption[]>([]);
  // One text box per row: a rejection reason or delivery details.
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Promise.all([list<Verification>("/verifications"), list<PendingRedemption>("/redemptions")]).then(
        ([ids, rewards]) => {
          setVerifications(ids);
          setRedemptions(rewards);
        },
        () => setError("Could not load the coin requests."),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That did not work.");
    } finally {
      setBusy(false);
    }
  };

  const field = (key: string, label: string) => (
    <input
      aria-label={label}
      placeholder={label}
      value={text[key] ?? ""}
      onChange={(event) => setText((prev) => ({ ...prev, [key]: event.target.value }))}
      className="min-w-[200px] flex-1 rounded-md border border-gray-200 px-2 py-1.5 text-sm"
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold text-gray-900">Coin Requests</h1>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-gray-900">College IDs to review</h2>
        {verifications.length === 0 && <p className="mt-2 text-sm text-gray-500">Nothing waiting.</p>}
        <ul>
          {verifications.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-2 border-b border-gray-100 py-3 last:border-b-0">
              <span className="w-full text-sm">
                <b>{row.student.name}</b> · {row.student.email} · {row.file_name}
              </span>
              <button type="button" className={BUTTON} onClick={() => void run(() => openFile(row.id))} disabled={busy}>
                Open file
              </button>
              {field(`v${row.id}`, "Reason, if rejecting")}
              <button type="button" className={BUTTON} disabled={busy} onClick={() => void run(() => post(`/verifications/${row.id}`, { approve: true }))}>
                Approve
              </button>
              <button type="button" className={BUTTON} disabled={busy || !text[`v${row.id}`]?.trim()} onClick={() => void run(() => post(`/verifications/${row.id}`, { approve: false, note: text[`v${row.id}`].trim() }))}>
                Reject
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-gray-900">Rewards to deliver</h2>
        {redemptions.length === 0 && <p className="mt-2 text-sm text-gray-500">Nothing waiting.</p>}
        <ul>
          {redemptions.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-2 border-b border-gray-100 py-3 last:border-b-0">
              <span className="w-full text-sm">
                <b>{row.title}</b> ({row.cost} coins) · {row.student.name} · {row.student.email}
                {row.note && <span className="block text-gray-600">{row.note}</span>}
              </span>
              {field(`r${row.id}`, "How it was delivered (the student sees this)")}
              <button type="button" className={BUTTON} disabled={busy || !text[`r${row.id}`]?.trim()} onClick={() => void run(() => post(`/redemptions/${row.id}/fulfil`, { delivery: text[`r${row.id}`] }))}>
                Mark delivered
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
