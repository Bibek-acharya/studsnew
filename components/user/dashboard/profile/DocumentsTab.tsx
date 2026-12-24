"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, FileText, Upload } from "lucide-react";
import { PROFILE_DOCUMENT_SLOTS, profileDocumentsApi, type ProfileDocument, type ProfileDocumentType } from "@/services/profileDocumentsApi";
import { Toast } from "@/components/ui/Toast";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import RetryError from "@/components/user/dashboard/help/RetryError";
import { btnOutline, btnPrimary, errorMessage } from "@/components/user/dashboard/posts/postHelpers";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ["pdf", "jpg", "jpeg", "png"];
const slotTypes = PROFILE_DOCUMENT_SLOTS.map((s) => s.type as string);

function size(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const small = `${btnOutline} !h-[38px]`;

interface RowProps {
  title: string;
  doc?: ProfileDocument;
  inputId?: string;
  busy: boolean;
  onPick?: (file: File) => void;
  onView: (doc: ProfileDocument) => void;
  onRemove: (doc: ProfileDocument) => void;
  status?: boolean;
}

function Row({ title, doc, inputId, busy, onPick, onView, onRemove, status = true }: RowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-xl border border-[#E4E7F2] px-[18px] py-4">
      <span aria-hidden="true" className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#F6F7FB] text-[#5B6178]">
        <FileText className="h-5 w-5" />
      </span>
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-[#0B1035]">{title}</span>
        {doc && <span className="truncate text-[13px] text-[#5B6178]">{doc.fileName} · {size(doc.fileSize)}</span>}
      </div>
      {status && (
        <span data-status={doc ? "uploaded" : "missing"} className={`rounded-full px-2.5 py-1 text-xs font-bold ${doc?.status === "verified" ? "bg-[#E7F6EC] text-[#15803D]" : doc?.status === "rejected" ? "bg-[#FDECEC] text-[#B91C1C]" : "bg-[#FEF3C7] text-[#92400E]"}`}>
          {!doc ? "Not uploaded" : doc.status === "verified" ? "Verified" : doc.status === "rejected" ? "Rejected, upload again" : "Waiting for review"}
        </span>
      )}
      {inputId && onPick && (
        <label htmlFor={inputId} className={`${small} cursor-pointer ${busy ? "pointer-events-none opacity-45" : ""}`}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          {doc ? "Replace" : "Upload"}
          <input id={inputId} type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} className="sr-only"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} />
        </label>
      )}
      {doc && (
        <>
          <button type="button" onClick={() => onView(doc)} className={small}>
            <Eye className="h-4 w-4" aria-hidden="true" />
            View
          </button>
          <button type="button" onClick={() => onRemove(doc)} disabled={busy} className={`${small} !text-[#B91C1C]`}>Remove</button>
        </>
      )}
    </div>
  );
}

export default function DocumentsTab() {
  const [docs, setDocs] = useState<ProfileDocument[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ProfileDocument | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });
  const inFlight = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, type: "success" | "error" = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const load = useCallback(
    () =>
      profileDocumentsApi.list().then(
        (list) => {
          setFailed(false);
          setDocs(list);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const upload = async (type: ProfileDocumentType, file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED.includes(ext)) return notify("Upload a PDF, JPG or PNG file", "error");
    if (file.size > MAX_BYTES) return notify("That file is over 10 MB. Choose a smaller one", "error");
    if (inFlight.current.has(type)) return;
    inFlight.current.add(type);
    setBusy(type);
    try {
      const saved = await profileDocumentsApi.upload(file, type);
      // The server keeps one file per slot, so the new one takes the old one's place.
      setDocs((prev) => [saved, ...(prev ?? []).filter((d) => d.type !== type)]);
      notify("Document uploaded");
    } catch (e) {
      notify(errorMessage(e, "The document couldn’t be uploaded. Please try again."), "error");
    } finally {
      inFlight.current.delete(type);
      setBusy(null);
    }
  };

  const view = async (doc: ProfileDocument) => {
    // Opened before the request so the browser treats it as a click, not a popup.
    const tab = window.open("", "_blank");
    if (!tab) return notify("Allow pop-ups for this site to view documents", "error");
    try {
      const blob = await profileDocumentsApi.fetchFile(doc.id);
      const url = URL.createObjectURL(blob);
      tab.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    } catch (e) {
      tab.close();
      notify(errorMessage(e, "We couldn’t open that file. Please try again."), "error");
    }
  };

  const remove = async () => {
    if (!removing || inFlight.current.has("remove")) return;
    inFlight.current.add("remove");
    setBusy("remove");
    try {
      await profileDocumentsApi.remove(removing.id);
      setDocs((prev) => (prev ?? []).filter((d) => d.id !== removing.id));
      notify("Document removed");
    } catch (e) {
      notify(errorMessage(e, "The document couldn’t be removed. Please try again."), "error");
    } finally {
      inFlight.current.delete("remove");
      setBusy(null);
      setRemoving(null);
    }
  };

  if (failed) return <RetryError message="We couldn’t load your documents." onRetry={load} />;
  if (docs === null) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3.5">
        {[0, 1, 2].map((i) => <div key={i} className="h-[76px] animate-pulse rounded-xl border border-[#E4E7F2]" />)}
      </div>
    );
  }

  const bySlot = new Map(docs.filter((d) => slotTypes.includes(d.type)).map((d) => [d.type, d]));
  const others = docs.filter((d) => !slotTypes.includes(d.type));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="flex items-center gap-3 text-xl font-bold text-[#0B1035]">
          <FileText className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
          Documents
        </h3>
        <span className="text-sm text-[#5B6178]">{bySlot.size} of {PROFILE_DOCUMENT_SLOTS.length} uploaded · PDF, JPG or PNG, up to 10 MB</span>
      </div>
      {PROFILE_DOCUMENT_SLOTS.map((slot) => (
        <Row
          key={slot.type}
          title={slot.label}
          doc={bySlot.get(slot.type)}
          inputId={`doc-input-${slot.type}`}
          busy={busy !== null}
          onPick={(file) => void upload(slot.type, file)}
          onView={(d) => void view(d)}
          onRemove={setRemoving}
        />
      ))}
      {others.length > 0 && (
        <>
          <h4 className="mt-2 text-sm font-bold text-[#5B6178]">Other documents</h4>
          {others.map((d) => <Row key={d.id} title={d.fileName} doc={d} busy={busy !== null} status={false} onView={(x) => void view(x)} onRemove={setRemoving} />)}
        </>
      )}
      {removing && (
        <DialogShell
          titleId="remove-document-title"
          title="Remove this document?"
          onClose={() => setRemoving(null)}
          locked={busy === "remove"}
          footer={
            <>
              <button type="button" onClick={() => setRemoving(null)} disabled={busy === "remove"} className={btnOutline}>Keep it</button>
              <button type="button" onClick={remove} disabled={busy === "remove"} className={`${btnPrimary} !bg-[#B91C1C] hover:!bg-[#991B1B]`}>Remove file</button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-[#2E3450]"><strong>{removing.fileName}</strong> will be deleted from your profile and from our storage. This can’t be undone.</p>
        </DialogShell>
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
