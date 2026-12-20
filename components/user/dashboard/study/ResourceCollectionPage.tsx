"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, UploadCloud } from "lucide-react";
import { Toast } from "@/components/ui/Toast";
import RetryError from "@/components/user/dashboard/help/RetryError";
import UploadDialog from "@/components/studyResources/upload/UploadDialog";
import { UPLOAD_KINDS } from "@/components/studyResources/upload/uploadConfig";
import { useResourceBookmarks } from "@/components/studyResources/useResourceBookmarks";
import { studyResourcesApi, type StudyResource } from "@/services/studyResourcesApi";
import { studyClassApi, classLabel, parseClassLabel } from "@/services/studyClassApi";
import { btnOutline, btnPrimary, card, errorMessage } from "@/components/user/dashboard/posts/postHelpers";
import ClassPicker from "./ClassPicker";
import DashboardResourceCard from "./DashboardResourceCard";
import { STUDY_KINDS, matchesKind, type StudyKind } from "./studyKinds";

type Tab = "saved" | "uploads";

export default function ResourceCollectionPage({ kind }: { kind: StudyKind }) {
  const cfg = STUDY_KINDS[kind];
  const upload = UPLOAD_KINDS[kind];
  const isVideo = kind === "video-lectures";

  const [tab, setTab] = useState<Tab>("saved");
  const [cls, setCls] = useState<string | null>(null);
  const [savedItems, setSavedItems] = useState<StudyResource[]>([]);
  const [uploads, setUploads] = useState<StudyResource[]>([]);
  const [recs, setRecs] = useState<StudyResource[]>([]);
  const [loadError, setLoadError] = useState("");
  const [recError, setRecError] = useState("");
  const [recTick, setRecTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<{ editing: StudyResource | null } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const { saved, toggle, error: bookmarkError } = useResourceBookmarks(true);

  const flash = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadLists = useCallback(
    () =>
      Promise.all([studyResourcesApi.listSavedResources(kind), studyResourcesApi.listMyUploads()]).then(
        ([s, m]) => {
          setSavedItems(s);
          setUploads(m.filter((r) => matchesKind(r.resource_type, kind)));
          setLoadError("");
        },
        (err) => setLoadError(errorMessage(err, "Could not load your resources.")),
      ),
    [kind],
  );

  const loadAll = useCallback(
    () =>
      Promise.all([
        loadLists(),
        studyClassApi.get().then(
          (c) => setCls(classLabel(c)),
          () => setCls(""),
        ),
      ]).then(() => setLoading(false)),
    [loadLists],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (cls === null) return;
    let cancelled = false;
    const { level, faculty } = parseClassLabel(cls);
    const facets = level ? { level: [level], faculty: [faculty] } : {};
    studyResourcesApi
      .listStudyResourcesWithAccess(
        { type: kind, sort: "popular", limit: 6, facets },
        { signedIn: false },
      )
      .then((p) => {
        if (!cancelled) {
          setRecs(p.items);
          setRecError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setRecError(errorMessage(err, "Could not load recommendations."));
      });
    return () => {
      cancelled = true;
    };
  }, [cls, kind, recTick]);

  async function changeClass(label: string) {
    const previous = cls;
    setCls(label);
    try {
      await studyClassApi.set(parseClassLabel(label));
    } catch (err) {
      setCls(previous);
      flash(errorMessage(err, "Could not save your class."), "error");
    }
  }

  async function toggleSave(id: number) {
    setBusyId(id);
    await toggle(id);
    await loadLists();
    setBusyId(null);
  }

  const className = cls ? `Recommended for ${cls}` : "Popular right now";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1035]">{cfg.label}</h1>
          <p className="mt-1 max-w-xl text-[15px] text-[#5B6178]">{cfg.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ClassPicker value={cls ?? ""} onChange={changeClass} disabled={cls === null} />
          <Link href={cfg.browseHref} className={btnOutline}>
            Browse {cfg.noun}
          </Link>
          <button type="button" onClick={() => setDialog({ editing: null })} className={btnPrimary}>
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            {upload.button}
          </button>
        </div>
      </div>

      <div role="tablist" className="flex gap-2 border-b border-[#E4E7F2]">
        {(
          [
            ["saved", "Saved", savedItems.length],
            ["uploads", "My uploads", uploads.length],
          ] as [Tab, string, number][]
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold ${
              tab === id ? "border-[#0000F0] text-[#0000F0]" : "border-transparent text-[#5B6178]"
            }`}
          >
            {label}
            <span className="rounded-full bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-bold text-[#0000F0]">{count}</span>
          </button>
        ))}
      </div>

      {loadError ? (
        <RetryError message={loadError} onRetry={() => {
            setLoading(true);
            void loadAll();
          }} />
      ) : loading ? (
        <p className="py-10 text-center text-sm text-[#5B6178]">Loading…</p>
      ) : tab === "saved" ? (
        savedItems.length === 0 ? (
          <section className={`${card} flex flex-col items-center gap-3 px-6 pb-12 pt-12 text-center`}>
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
              <Bookmark className="h-9 w-9" aria-hidden="true" />
            </span>
            <h3 className="text-xl font-bold text-[#0B1035]">No bookmarked {cfg.noun} yet</h3>
            <p className="max-w-md text-[15px] text-[#5B6178]">
              Tap <strong>Save</strong> on anything below, or the bookmark icon on the {cfg.label} page, and it will appear here.
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <button type="button" onClick={() => setDialog({ editing: null })} className={btnPrimary}>
                {upload.button}
              </button>
              <Link href={cfg.browseHref} className={btnOutline}>
                Browse {cfg.noun}
              </Link>
            </div>
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {savedItems.map((r) => (
              <DashboardResourceCard
                key={r.id}
                resource={r}
                browseHref={cfg.browseHref}
                saved={saved.has(r.id)}
                saveBusy={busyId === r.id}
                onToggleSave={() => void toggleSave(r.id)}
                isVideo={isVideo}
              />
            ))}
          </div>
        )
      ) : uploads.length === 0 ? (
        <section className={`${card} flex flex-col items-center gap-3 px-6 pb-12 pt-12 text-center`}>
          <h3 className="text-xl font-bold text-[#0B1035]">You haven’t uploaded any {cfg.noun}</h3>
          <p className="max-w-md text-[15px] text-[#5B6178]">
            Share what helped you study. Our team checks each upload before other students can see it.
          </p>
          <button type="button" onClick={() => setDialog({ editing: null })} className={btnPrimary}>
            {upload.button}
          </button>
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {uploads.map((r) => (
            <DashboardResourceCard
              key={r.id}
              resource={r}
              browseHref={cfg.browseHref}
              showStatus
              onEdit={() => setDialog({ editing: r })}
              isVideo={isVideo}
            />
          ))}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1035]">{className}</h2>
          <span className="text-[13px] text-[#5B6178]">
            Popular {cfg.noun} {cls ? "for your class" : "across every class"}. Save the ones you want to keep.
          </span>
        </div>
        {recError ? (
          <RetryError message={recError} onRetry={() => setRecTick((n) => n + 1)} />
        ) : recs.length === 0 ? (
          <p className="text-sm text-[#5B6178]">No {cfg.noun} for this class yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recs.map((r) => (
              <DashboardResourceCard
                key={r.id}
                resource={r}
                browseHref={cfg.browseHref}
                saved={saved.has(r.id)}
                saveBusy={busyId === r.id}
                onToggleSave={() => void toggleSave(r.id)}
                isVideo={isVideo}
              />
            ))}
          </div>
        )}
      </section>

      {bookmarkError && <Toast message={bookmarkError} type="error" />}
      {toast && <Toast message={toast.message} type={toast.type} />}
      {dialog && (
        <UploadDialog
          kind={kind}
          editing={dialog.editing}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setTab("uploads");
            void loadLists();
            flash(dialog.editing ? "Details updated." : "Submitted for review.");
          }}
        />
      )}
    </div>
  );
}
