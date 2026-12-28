"use client";

import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Plus, Share, X } from "lucide-react";
import ShareCollegeModal from "@/app/find-college/[id]/ShareCollegeModal";
import Modal from "@/components/ui/Modal";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import { useAuth } from "@/services/AuthContext";
import AskCollegeDialog from "./AskCollegeDialog";
import CollegeOptions from "./CollegeOptions";
import CompareTable from "./CompareTable";
import type { CompareCollege, Level } from "./compareData";
import { buildSections, levelsOf, TABS, unionPrograms, type TabKey } from "./compareTables";
import { useSavedColleges } from "./useSavedColleges";

const ACTION = "flex h-11 items-center gap-2 rounded-lg px-2.5 text-[15px] font-semibold hover:bg-[#f3f4f6] disabled:opacity-60";
const GUTTER = "px-3 xs:px-4 sm:px-6 lg:px-8";
const FIRST_REVIEWS = 3;

type Dialog =
  | { type: "change"; index: number }
  | { type: "share"; url: string }
  | { type: "ask"; college: CompareCollege }
  | { type: "photo"; url: string; college: CompareCollege };

function ChangeCollegeDialog({
  title, skip, onPick, onClose,
}: {
  title: string;
  skip: number[];
  onPick: (id: number) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <DialogShell
      titleId="change-college-title"
      title={<h2 id="change-college-title" className="text-xl font-bold leading-7 text-[#111827]">{title}</h2>}
      initialFocusRef={inputRef}
      onClose={onClose}
    >
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        aria-label="Search college name"
        placeholder="Search college name..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-[52px] w-full shrink-0 rounded-full border border-[#aab2c0] px-[22px] text-base text-[#1f2937]"
      />
      <CollegeOptions
        query={query}
        skip={skip}
        onPick={(college) => onPick(college.id)}
        className="max-h-96 rounded-lg border border-[#eceef1]"
      />
    </DialogShell>
  );
}

export default function CollegeComparisonResultPage({ colleges }: { colleges: CompareCollege[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const [loading, startTransition] = useTransition();
  const [tab, setTab] = useState<TabKey>("overview");
  const [diff, setDiff] = useState(false);
  const [level, setLevel] = useState<Level>();
  const [program, setProgram] = useState("");
  const [allReviews, setAllReviews] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const saved = useSavedColleges(colleges, isAuthenticated);

  const ids = colleges.map((college) => college.id);
  const pathFor = (next: number[]) => `${pathname}?${next.map((id, i) => `college${i + 1}=${id}`).join("&")}`;
  const show = (next: number[]) => {
    setDialog(null);
    startTransition(() => router.replace(pathFor(next), { scroll: false }));
  };
  /** Saving and messaging need an account. */
  const signedIn = (action: () => void) => () => {
    if (isAuthenticated) action();
    else router.push(`/login?redirect=${encodeURIComponent(pathFor(ids))}`);
  };
  const close = () => setDialog(null);

  const active = TABS.find((t) => t.key === tab)!;
  const levels = levelsOf(colleges);
  const currentLevel = level && levels.includes(level) ? level : levels[0];
  const programs = unionPrograms(colleges);
  const currentProgram = programs.find((p) => p.key === program) ?? programs[0];
  const mostReviews = Math.max(...colleges.map((college) => college.reviews.length));
  const sections = buildSections(tab, colleges, {
    level: currentLevel,
    program: currentProgram?.key,
    reviews: allReviews ? undefined : FIRST_REVIEWS,
  })
    .map((section) => ({ ...section, rows: section.rows.filter((row) => !(diff && active.diff && row.hideOnDiff)) }))
    .filter((section) => section.rows.length);
  const title = colleges.map((college) => college.name).join(" vs ");

  return (
    <div aria-busy={loading} className={`mb-10 bg-white text-[#171717] ${loading ? "opacity-60 transition-opacity" : ""}`}>
      <div className={GUTTER}>
        <div className="mx-auto flex w-full max-w-350 flex-wrap items-center justify-between gap-x-6 gap-y-2.5 pt-5 md:pt-8">
          <h1 className="flex-[1_1_320px] text-pretty text-2xl font-bold leading-tight tracking-[-0.03em] text-[#111827] md:text-[30px]">
            {title}
          </h1>
          <div className="-mx-2.5 flex flex-wrap gap-1">
            {colleges.length === 2 && (
              <button type="button" onClick={() => setDialog({ type: "change", index: 2 })} className={`${ACTION} text-brand-blue`}>
                <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2.4} />
                Add college
              </button>
            )}
            <button
              type="button"
              aria-pressed={saved.saved}
              disabled={saved.busy}
              onClick={signedIn(saved.toggle)}
              className={`${ACTION} ${saved.saved ? "text-brand-blue" : "text-[#4b5563]"}`}
            >
              <Bookmark aria-hidden="true" className={`h-4 w-4 ${saved.saved ? "fill-current" : ""}`} />
              {saved.saved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setDialog({ type: "share", url: window.location.origin + pathFor(ids) })}
              className={`${ACTION} text-[#4b5563]`}
            >
              <Share aria-hidden="true" className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>
      </div>

      <div className={`sticky top-0 z-[12] border-b border-[#dfe3ec] bg-white ${GUTTER}`}>
        <div role="group" aria-label="Comparison sections" className="no-scrollbar mx-auto flex w-full max-w-350 gap-6 overflow-x-auto pt-1.5 md:gap-8">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={t.key === tab}
              onClick={() => {
                setTab(t.key);
                setDiff(false);
              }}
              className={`h-[50px] shrink-0 whitespace-nowrap border-b-[3px] text-[15px] font-semibold ${
                t.key === tab ? "border-brand-blue text-brand-blue" : "border-transparent text-[#4b5563] hover:text-[#111827]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <section className={`pb-16 pt-5 ${GUTTER}`}>
        <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.02em] text-[#111827]">{active.head}</h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {tab === "academics" && levels.length > 1 && (
                <div role="group" aria-label="Study level" className="flex flex-wrap gap-2">
                  {levels.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={l === currentLevel}
                      onClick={() => setLevel(l)}
                      className={`h-11 rounded-[10px] border px-[18px] text-[15px] font-semibold ${
                        l === currentLevel
                          ? "border-brand-blue bg-brand-blue text-white"
                          : "border-[#c9cfda] bg-white text-[#334155] hover:border-brand-blue"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
              {(tab === "fees" || tab === "admission") && currentProgram && (
                <label className="flex items-center gap-3 text-[15px] font-semibold text-[#111827]">
                  Program
                  <select
                    value={currentProgram.key}
                    onChange={(event) => setProgram(event.target.value)}
                    className="h-[46px] w-[210px] min-w-0 rounded-[10px] border border-[#aab2c0] bg-white px-3 text-base font-normal md:w-[300px]"
                  >
                    {programs.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.name}
                        {p.offeredBy.length < colleges.length && ` (${p.offeredBy.map((c) => c.name).join(", ")} only)`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {active.diff && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#374151]">
                  <input type="checkbox" role="switch" checked={diff} onChange={() => setDiff(!diff)} className="peer sr-only" />
                  <span
                    aria-hidden="true"
                    className="relative h-5 w-9 shrink-0 rounded-full bg-[#8b93a1] transition-colors after:absolute after:left-[3px] after:top-[3px] after:h-3.5 after:w-3.5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-brand-blue peer-checked:after:translate-x-4 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#7d8dff] motion-reduce:transition-none motion-reduce:after:transition-none"
                  />
                  {tab === "academics"
                    ? `Only programs ${colleges.length > 2 ? `all ${colleges.length}` : "both"} offer`
                    : "Show only differences"}
                </label>
              )}
            </div>
          </div>

          {sections.length === 0 && (
            <p role="status" className="text-[15px] text-[#4b5563]">
              {tab === "academics" ? "These colleges share no programs at this level." : "These colleges are the same here."}
            </p>
          )}
          <CompareTable
            colleges={colleges}
            sections={sections}
            onSwap={(index) => setDialog({ type: "change", index })}
            onRemove={(index) => show(ids.filter((_, i) => i !== index))}
            onAsk={(college) => signedIn(() => setDialog({ type: "ask", college }))()}
            onPhoto={(url, college) => setDialog({ type: "photo", url, college })}
          />
          {tab === "reviews" && !allReviews && mostReviews > FIRST_REVIEWS && (
            <button type="button" onClick={() => setAllReviews(true)} className="h-11 self-start rounded-lg px-2.5 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4f6]">
              Show all reviews
            </button>
          )}
          <p className="text-sm leading-[21px] text-[#4b5563]">
            These figures come from the colleges. Check with the college before you apply.
          </p>
        </div>
      </section>

      {/* The dialogs sit at z-50, under the site header, unless their layer is raised. */}
      <div className="relative z-[200]">
        {dialog?.type === "change" && (
          <ChangeCollegeDialog
            title={colleges[dialog.index] ? `Swap ${colleges[dialog.index].name}` : "Add a college"}
            skip={ids}
            onPick={(id) => {
              const next = [...ids];
              next[dialog.index] = id;
              show(next);
            }}
            onClose={close}
          />
        )}
        {dialog?.type === "ask" && <AskCollegeDialog college={dialog.college} onClose={close} />}
        <ShareCollegeModal
          collegeName={title}
          isOpen={dialog?.type === "share"}
          onClose={close}
          shareUrl={dialog?.type === "share" ? dialog.url : ""}
          shareTitle={title}
          shareText={`Compare ${title} on StudSphere`}
        />
        <Modal
          open={dialog?.type === "photo"}
          onClose={close}
          labelledBy="compare-photo-title"
          describedBy="compare-photo-title"
          panelClassName="!max-w-[900px]"
        >
          {dialog?.type === "photo" && (
            <>
              <div className="flex items-center justify-between gap-4">
                <h2 id="compare-photo-title" className="text-xl font-bold text-[#111827]">{dialog.college.name}</h2>
                <button type="button" data-modal-initial onClick={close} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#374151] hover:bg-[#f3f4f6]">
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- photos come from any host */}
              <img src={dialog.url} alt={`Campus of ${dialog.college.name}`} className="mt-4 max-h-[70vh] w-full rounded-md object-contain" />
            </>
          )}
        </Modal>
      </div>
    </div>
  );
}
