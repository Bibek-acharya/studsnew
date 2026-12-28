import type { ReactNode } from "react";
import Link from "next/link";
import { Bookmark, Search, Share2, SlidersHorizontal } from "lucide-react";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import type { Step } from "./steps";
import { CTA, Picture } from "./Wizard";

// The screens the college and scholarship recommenders share.

export type View = "all" | "recommended" | "shortlist";

export const GUTTER = "mx-auto w-full max-w-350 px-3 xs:px-4 sm:px-6 lg:px-8";
export const GRID = "mt-7 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3";
export const OUTLINED = "inline-flex items-center gap-2.5 rounded-[10px] border border-[#c3c7d0] bg-white font-semibold text-[#1f2937] hover:bg-[#f9fafb]";
export const SELECT = "h-[54px] w-full rounded-[10px] border border-[#c3c7d0] bg-white px-[18px] text-base font-semibold text-[#111827]";
/** Sits above the phone's tab bar, which is 64px high. */
const BAR = "sticky bottom-16 z-20 border-t border-[#dfe2e7] bg-white md:bottom-0";

export function Intro({ title, text, picture, resume, onStart }: {
  title: string; text: string; picture: string; resume: boolean; onStart: () => void;
}) {
  return (
    <div className="flex min-h-[calc(100vh-149px)] items-center justify-center bg-white px-3 py-8 text-[#111827] xs:px-4 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-350 items-center gap-8 lg:grid-cols-2 lg:gap-20">
        <div className="flex min-w-0 flex-col items-start gap-[18px]">
          <h1 className="text-balance text-[34px] font-bold leading-[1.14] tracking-[-0.03em] sm:text-[clamp(36px,4.4vw,56px)]">{title}</h1>
          <p className="max-w-[46ch] text-base leading-[1.6] text-[#4b5563] sm:text-lg">{text}</p>
          <button type="button" onClick={onStart} className={`${CTA} mt-2.5 min-h-[54px] rounded-[11px] px-8 text-[17px] font-semibold`}>
            {resume ? "Continue" : "Get started"}
          </button>
        </div>
        <div>
          <Picture name={picture} className="h-65 lg:h-[min(400px,58vh)]" />
          <p className="mt-3 text-center text-xs text-[#5b6472]">
            Free illustrations from <a href="https://www.streamlinehq.com" target="_blank" rel="noopener" className="underline hover:text-brand-blue">Streamline</a>
          </p>
        </div>
      </div>
    </div>
  );
}

export function Loading({ text }: { text: string }) {
  return (
    <section role="status" className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center">
      <Picture name="finding-seek" className="h-[360px] max-w-[460px] motion-safe:animate-pulse" />
      <h1 className="text-[25px] font-semibold leading-[1.22] tracking-[-0.02em] text-[#111827] lg:text-[32px]">{text}</h1>
    </section>
  );
}

const heading = (id: string, text: string) => <h2 id={id} className="text-xl font-bold leading-7 text-[#111827]">{text}</h2>;

export function LoginDialog({ text, href, onSkip, onClose }: { text: string; href: string; onSkip: () => void; onClose: () => void }) {
  return (
    <DialogShell titleId="login-title" title={heading("login-title", "Log in to continue")} onClose={onClose}>
      <p className="text-[15px] leading-[23px] text-[#4b5563]">{text}</p>
      <Link href={href} className={`${CTA} grid h-[50px] shrink-0 place-items-center`}>Log in</Link>
      <button type="button" onClick={onSkip} className="h-12 shrink-0 rounded-[10px] text-base font-semibold text-[#374151] hover:bg-[#f3f4f6]">
        Not now
      </button>
    </DialogShell>
  );
}

export function RefineDialog({ steps, onEdit, onRestart, onClose }: {
  steps: Pick<Step, "name" | "summary">[]; onEdit: (index: number) => void; onRestart: () => void; onClose: () => void;
}) {
  return (
    <DialogShell titleId="refine-title" title={heading("refine-title", "Refine your answers")} onClose={onClose}>
      <ul className="-my-2 divide-y divide-[#e9ebef]">
        {steps.map(({ name, summary }, i) => (
          <li key={name} className="flex min-h-14 items-center gap-3.5">
            <span className="min-w-0 flex-1 py-[7px]">
              <span className="block text-[13px] leading-[19px] text-[#5b6472]">{name}</span>
              <span className="block text-[15px] font-semibold leading-[21px] text-[#111827]">{summary || "Skipped"}</span>
            </span>
            <button type="button" onClick={() => onEdit(i)} aria-label={`Edit ${name}`} className="-mr-3 min-h-11 rounded-lg px-3 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4ff]">
              Edit
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onRestart} className="h-12 w-full shrink-0 rounded-[10px] border border-[#c3c7d0] text-[15px] font-semibold text-[#1f2937] hover:bg-[#f9fafb]">
        Start again
      </button>
    </DialogShell>
  );
}

export function CompareTable<T extends { id: number }>({ items, head, rows, onClose, children }: {
  items: T[]; head: (item: T) => ReactNode; rows: [string, (item: T) => string][]; onClose: () => void; children?: ReactNode;
}) {
  return (
    <DialogShell size="wide" titleId="compare-title" title={heading("compare-title", "Compare your shortlist")} onClose={onClose}>
      <div className="shrink-0 overflow-x-auto rounded-[10px] border border-[#dfe3ec]">
        <table className="w-full min-w-[520px] table-fixed text-left align-top">
          <thead>
            <tr>
              <th scope="col" className="w-[24%] p-3.5 align-bottom text-sm text-[#475569]">Compare</th>
              {items.map((item) => (
                <th key={item.id} scope="col" className="p-3.5 align-bottom text-[15px] leading-[21px] text-[#111827]">{head(item)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-t border-[#e9ecf3] align-top">
                <th scope="row" className="px-3.5 py-[13px] text-sm font-semibold leading-5 text-[#475569]">{label}</th>
                {items.map((item) => (
                  <td key={item.id} className="px-3.5 py-[13px] text-[15px] font-semibold leading-[22px] text-[#1f2937]">{value(item)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {children}
    </DialogShell>
  );
}

export function SelectBar({ selected, total, onAll, onShortlist }: { selected: number; total: number; onAll: () => void; onShortlist: () => void }) {
  return (
    <div className={BAR}>
      <div className={`${GUTTER} flex min-h-20 items-center justify-between gap-3 py-3`}>
        <label className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3.5 gap-y-0.5 text-base font-bold text-[#111827]">
          Select all
          <input type="checkbox" checked={selected === total} onChange={onAll} className="h-[22px] w-[22px] cursor-pointer accent-brand-blue" />
          <span aria-live="polite" className="text-[15px] font-medium text-[#4b5563]">({selected}/{total} selected)</span>
        </label>
        <button type="button" onClick={onShortlist} className={`${CTA} h-13 shrink-0 px-[18px] sm:px-7`}>View shortlist</button>
      </div>
    </div>
  );
}

/** The search box, with the filters beside it. */
export function ListTools({ noun, find, onFind, children }: { noun: string; find: string; onFind: (find: string) => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <label className="flex h-[54px] min-w-0 flex-1 shrink-0 items-center gap-3 rounded-[10px] border border-[#c3c7d0] px-[18px] focus-within:border-brand-blue sm:shrink">
        <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#6b7280]" strokeWidth={1.8} />
        <input
          type="search"
          aria-label={`Search for ${noun}s`}
          placeholder={`Search for ${noun}s`}
          value={find}
          onChange={(event) => onFind(event.target.value)}
          className="h-[50px] min-w-0 flex-1 bg-transparent text-base text-[#111827] outline-none"
        />
      </label>
      {children}
    </div>
  );
}

/** The recommended list and the shortlist, as two tabs. */
export function ListView({ noun, view, empty, picked, share, action, onView, onRefine, onCompare, children }: {
  noun: "college" | "scholarship";
  view: View;
  empty: boolean;
  /** How many are in the shortlist. */
  picked: number;
  share: string;
  /** Beside the refine button. */
  action?: ReactNode;
  onView: (view: View) => void;
  onRefine: () => void;
  onCompare: () => void;
  children: ReactNode;
}) {
  const canCompare = picked === 2 || picked === 3;
  const tabs = [
    ["recommended", <>Recommended<span className="hidden capitalize sm:inline"> {noun}s</span></>],
    ["shortlist", `Your Shortlist (${picked})`],
  ] as const;
  return (
    <div className="flex min-h-[calc(100vh-149px)] flex-col bg-white">
      <div className="border-b border-[#dfe2e7]">
        <div className={`${GUTTER} flex items-end justify-between gap-x-6`}>
          <div className="no-scrollbar flex min-w-0 gap-6 overflow-x-auto sm:gap-10">
            {tabs.map(([key, text]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => onView(key)}
                className={`h-16 shrink-0 whitespace-nowrap border-b-[3px] pt-[3px] text-[15px] font-bold sm:text-[17px] ${view === key ? "border-brand-blue text-brand-blue" : "border-transparent text-[#4b5563] hover:text-[#111827]"}`}
              >
                {text}
              </button>
            ))}
          </div>
          <div className="-mr-3 mb-2.5 flex shrink-0 items-center gap-3">
            {action}
            <button type="button" aria-label="Refine your answers" onClick={onRefine} className="inline-flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-[15px] font-semibold text-[#1f2937] hover:bg-[#f3f4f6]">
              <SlidersHorizontal aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
              <span className="hidden lg:inline">Refine your answers</span>
            </button>
          </div>
        </div>
      </div>
      <section className={`${GUTTER} flex-1 pb-12 pt-5 sm:pt-7`}>
        <h1 className="sr-only">{view === "shortlist" ? "Your shortlist" : `Recommended ${noun}s`}</h1>
        {!empty ? children : (
          <div className="flex flex-col items-center gap-2.5 py-14 text-center">
            <Bookmark aria-hidden="true" className="h-11 w-11 text-brand-blue" strokeWidth={1.6} />
            <h2 className="mt-1.5 text-[22px] font-bold leading-[30px] text-[#111827]">Your shortlist is empty</h2>
            <p className="max-w-[44ch] text-base leading-[25px] text-[#4b5563]">Press the bookmark on a {noun} to save it here.</p>
            <button type="button" onClick={() => onView("recommended")} className={`${CTA} mt-3 h-[50px] px-7`}>See recommended {noun}s</button>
          </div>
        )}
      </section>
      {view === "shortlist" && picked > 0 && (
        <div className={BAR}>
          <div className={`${GUTTER} flex min-h-20 items-center justify-between gap-3 py-3`}>
            <p aria-live="polite" className="text-[15px] font-bold leading-[23px] text-[#111827] sm:text-base">
              {picked === 1 ? `Add 1 more ${noun} to compare` : canCompare ? `${picked} ${noun}s in your shortlist` : "Keep 2 or 3 to compare"}
            </p>
            <div className="flex shrink-0 gap-3">
              <Link href={share} target="_blank" rel="noopener" aria-label="Share with family" className={`${OUTLINED} h-13 px-[18px] text-base`}>
                <Share2 aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
                <span className="hidden lg:inline">Share with family</span>
              </Link>
              <button type="button" disabled={!canCompare} onClick={onCompare} className={`${CTA} h-13 px-[18px] sm:px-7`}>
                Compare<span className="hidden sm:inline"> side by side</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
