"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, FileText, MessageSquare, Plus } from "lucide-react";
import { myApplicationsApi, type ApplicationKind, type StudentApplication } from "@/services/myApplicationsApi";
import { Toast } from "@/components/ui/Toast";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import RetryError from "@/components/user/dashboard/help/RetryError";
import { btnOutline, btnPrimary, card, errorMessage, field, mediaUrl } from "@/components/user/dashboard/posts/postHelpers";
import MessageCollegeDialog from "./MessageCollegeDialog";
import { appliedOn, FILTERS, stats, statusLabel, STATUS_STYLES, STEPS, type StatusFilter } from "./applicationHelpers";

const COPY: Record<ApplicationKind, { cta: string; href: string; emptyTitle: string; emptyText: string }> = {
  college: {
    cta: "Start an application",
    href: "/find-college",
    emptyTitle: "You haven’t applied to any college yet",
    emptyText: "Find colleges and courses that fit you, then apply in a few steps.",
  },
  scholarship: {
    cta: "Apply for a scholarship",
    href: "/scholarship-finder",
    emptyTitle: "No scholarship applications yet",
    emptyText: "Apply for scholarships that match your level and faculty.",
  },
};

function Steps({ app }: { app: StudentApplication }) {
  const withdrawn = statusLabel(app.status) === "Withdrawn";
  return (
    <ol aria-label="Application progress" className="grid grid-cols-4">
      {STEPS.map((label, i) => {
        const done = !withdrawn && i <= app.stage;
        const current = !withdrawn && i === app.stage;
        return (
          <li key={label} aria-current={current ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className={`absolute left-1/2 top-[11px] h-0.5 w-full ${!withdrawn && i < app.stage ? "bg-[#0000F0]" : "bg-[#E4E7F2]"}`} />
            )}
            <span className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 ${done ? "border-[#0000F0] bg-[#0000F0] text-white" : "border-[#CDD2E4] bg-white"}`}>
              {done && !current && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </span>
            <span className={`px-0.5 text-[11px] leading-tight sm:text-xs ${current ? "font-bold text-[#0000F0]" : done ? "font-medium text-[#0B1035]" : "font-medium text-[#8A90A8]"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ApplicationCard({ app, onMessage, onWithdraw }: { app: StudentApplication; onMessage: () => void; onWithdraw: () => void }) {
  const [open, setOpen] = useState(false);
  const label = statusLabel(app.status);
  const initials = (app.organisation || app.title).split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <article className={`${card} overflow-hidden`}>
      <div className="flex flex-col gap-[18px] px-5 py-5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span aria-hidden="true" className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-[#EEF3FF] text-base font-bold text-[#2563EB]">{initials}</span>
          <div className="flex min-w-0 flex-1 basis-48 flex-col">
            <h3 className="break-words text-[17px] font-bold text-[#0B1035]">{app.title}</h3>
            {app.organisation && <span className="text-sm text-[#2E3450]">{app.organisation}</span>}
            <span className="text-[13px] text-[#5B6178]">{[app.subtitle, appliedOn(app.appliedAt), app.reference].filter(Boolean).join(" · ")}</span>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLES[label]}`}>{label}</span>
        </div>
        <Steps app={app} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${btnOutline} !h-10`}>
            Details
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {app.institutionId !== null && (
            <button type="button" onClick={onMessage} className={`${btnOutline} !h-10`}>
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Message college
            </button>
          )}
          <span className="flex-1" />
          {app.canWithdraw && (
            <button type="button" onClick={onWithdraw} className={`${btnOutline} !h-10 !text-[#B91C1C]`}>Withdraw</button>
          )}
        </div>
        {open && (
          <div className="grid gap-4 border-t border-[#EEF0F6] pt-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold tracking-wide text-[#8A90A8]">YOUR STATEMENT</span>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#2E3450]">{app.statement || "You didn’t add a statement."}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold tracking-wide text-[#8A90A8]">DOCUMENTS SENT</span>
              {app.documents.length === 0 && <span className="text-sm text-[#5B6178]">No documents were attached.</span>}
              {app.documents.map((d, i) => (
                <a key={`${d.label}-${i}`} href={mediaUrl(d.url)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[10px] bg-[#F6F7FB] px-3 py-2 text-sm font-medium text-[#0000F0]">
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 truncate">{d.label}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function ApplicationsPage() {
  const [apps, setApps] = useState<StudentApplication[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<ApplicationKind>("college");
  const [filter, setFilter] = useState<StatusFilter>("All statuses");
  const [messaging, setMessaging] = useState<StudentApplication | null>(null);
  const [withdrawing, setWithdrawing] = useState<StudentApplication | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (message: string, type: "success" | "error" = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const load = useCallback(
    () =>
      myApplicationsApi.list().then(
        (list) => {
          setFailed(false);
          setApps(list);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const withdraw = async () => {
    if (!withdrawing || busy) return;
    setBusy(true);
    try {
      await myApplicationsApi.withdraw(withdrawing.kind, withdrawing.id);
      notify("Application withdrawn");
    } catch (e) {
      notify(errorMessage(e, "The application could not be withdrawn. Please try again."), "error");
    } finally {
      setBusy(false);
      setWithdrawing(null);
      void load();
    }
  };

  const all = apps ?? [];
  const inTab = all.filter((a) => a.kind === tab);
  const shown = inTab.filter((a) => filter === "All statuses" || statusLabel(a.status) === filter);
  const copy = COPY[tab];
  const tabs: Array<[ApplicationKind, string]> = [
    ["college", `College applications (${all.filter((a) => a.kind === "college").length})`],
    ["scholarship", `Scholarship applications (${all.filter((a) => a.kind === "scholarship").length})`],
  ];

  if (failed) return <section className={card}><RetryError message="We couldn’t load your applications." onRetry={load} /></section>;
  if (apps === null) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => <div key={i} className={`${card} h-32 animate-pulse`} />)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[22px]">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {stats(all).map(([label, value]) => (
          <div key={label} className={`${card} flex flex-col gap-0.5 px-5 py-4`}>
            <span className="text-2xl font-extrabold">{value}</span>
            <span className="text-[13px] text-[#5B6178]">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EEF0F6] p-[5px]">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setFilter("All statuses"); }}
              className={`min-h-10 rounded-[9px] px-[18px] text-[15px] font-semibold ${tab === id ? "bg-white text-[#0B1035] shadow-sm" : "text-[#5B6178]"}`}>
              {label}
            </button>
          ))}
        </div>
        <span className="hidden flex-1 sm:block" />
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value as StatusFilter)} className={`${field} h-[42px] !w-auto min-w-[170px] !text-sm`}>
          {FILTERS.map((f) => <option key={f}>{f}</option>)}
        </select>
        <Link href={copy.href} className={btnPrimary}>
          <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
          {copy.cta}
        </Link>
      </div>
      {shown.length === 0 ? (
        <section className={`${card} flex flex-col items-center gap-3.5 px-6 pb-16 pt-14 text-center`}>
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
            <FileText className="h-10 w-10" aria-hidden="true" />
          </span>
          <h3 className="mt-2 text-[21px] font-bold text-[#0B1035]">{inTab.length ? "No applications with this status" : copy.emptyTitle}</h3>
          <p className="max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">{inTab.length ? "Choose another status in the filter." : copy.emptyText}</p>
          <Link href={copy.href} className={`${btnPrimary} mt-2`}>{copy.cta}</Link>
        </section>
      ) : (
        <div className="flex flex-col gap-3.5">
          {shown.map((app) => (
            <ApplicationCard key={`${app.kind}-${app.id}`} app={app} onMessage={() => setMessaging(app)} onWithdraw={() => setWithdrawing(app)} />
          ))}
        </div>
      )}
      {messaging && messaging.institutionId !== null && (
        <MessageCollegeDialog institutionId={messaging.institutionId} college={messaging.organisation} onClose={() => setMessaging(null)} />
      )}
      {withdrawing && (
        <DialogShell
          titleId="withdraw-title"
          title="Withdraw this application?"
          onClose={() => setWithdrawing(null)}
          locked={busy}
          footer={
            <>
              <button type="button" onClick={() => setWithdrawing(null)} disabled={busy} className={btnOutline}>Keep it</button>
              <button type="button" onClick={withdraw} disabled={busy} className={`${btnPrimary} !bg-[#B91C1C] hover:!bg-[#991B1B]`}>Withdraw application</button>
            </>
          }
        >
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-[#2E3450]">
            <p>
              Your application for <strong>{withdrawing.title}</strong> will be marked as withdrawn
              {withdrawing.organisation ? ` and ${withdrawing.organisation} will see that` : ""}. This can’t be undone.
            </p>
            {withdrawing.paid && <p className="rounded-[10px] bg-[#FEF3C7] px-3 py-2 text-[#92400E]">You paid a fee for this application. It won’t be refunded automatically.</p>}
          </div>
        </DialogShell>
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
