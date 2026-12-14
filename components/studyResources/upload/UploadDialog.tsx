"use client";

import React, { useId, useRef, useState } from "react";
import { CheckCircle2, FileText, UploadCloud, X } from "lucide-react";
import Modal from "@/components/ui/Modal";
import {
  buildStudyResourceUploadFormData,
  studyResourcesApi,
  type StudyResource,
} from "@/services/studyResourcesApi";
import {
  BOARDS,
  DIFFICULTIES,
  EMPTY_DETAILS,
  FACULTIES,
  LEVELS,
  UPLOAD_KINDS,
  detailErrors,
  detailsOf,
  examYears,
  withCurrent,
  type UploadDetails,
  type UploadKind,
} from "./uploadConfig";

interface UploadDialogProps {
  kind: UploadKind;
  onClose: () => void;
  /** Called with the saved row after a submit or an edit. */
  onSaved: (resource: StudyResource) => void;
  /** When set, the dialog edits this submission's details (no file step). */
  editing?: StudyResource | null;
}

const STEP_LABELS = ["File", "Details", "Review"];
const FIELD =
  "h-11 w-full rounded-lg border bg-white px-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]";

function sizeLabel(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * The student upload flow: File, Details, Review, then a confirmation that the
 * upload is in review. The same dialog edits the details of a submission that is
 * still pending (starting on the details step, with no file to choose).
 */
export default function UploadDialog({
  kind,
  onClose,
  onSaved,
  editing,
}: UploadDialogProps) {
  const cfg = UPLOAD_KINDS[kind];
  const uid = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isEdit = Boolean(editing);
  const [step, setStep] = useState(isEdit ? 2 : 1);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [details, setDetails] = useState<UploadDetails>(
    editing ? detailsOf(editing) : EMPTY_DETAILS,
  );
  const [touched, setTouched] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [dragging, setDragging] = useState(false);

  const errors = detailErrors(kind, details);
  const valid = Object.keys(errors).length === 0;
  const set = <K extends keyof UploadDetails>(
    key: K,
    value: UploadDetails[K],
  ) => setDetails((prev) => ({ ...prev, [key]: value }));

  const takeFile = (picked: File | null | undefined) => {
    setFileError("");
    if (!picked) return;
    const ext = picked.name.split(".").pop()?.toLowerCase() ?? "";
    if (!cfg.extensions.includes(ext)) {
      setFileError(
        `That file type is not supported. Use ${cfg.fileNote.split(" · ")[0]}.`,
      );
      return;
    }
    if (picked.size > cfg.maxBytes) {
      setFileError(`That file is larger than ${cfg.maxLabel}.`);
      return;
    }
    setFile(picked);
    if (!details.title.trim()) {
      set("title", picked.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    }
  };

  const facetsOf = () => ({
    level: details.level,
    faculty: details.faculty,
    subject: details.subject,
    board: details.board,
    language: details.language,
    examType: kind === "past-questions" ? details.examType : "",
    difficulty: kind === "model-questions" ? details.difficulty : "",
    academicYear: kind === "syllabus" ? details.academicYear : "",
    pages: Number(details.pages) || null,
    examMinutes:
      kind === "model-questions" ? Number(details.examMinutes) || null : null,
  });

  const submit = async () => {
    setBusy(true);
    setSubmitError("");
    try {
      let saved: StudyResource;
      if (editing) {
        saved = await studyResourcesApi.editMyUpload(editing.id, {
          title: details.title.trim(),
          description: details.description,
          year: kind === "past-questions" ? details.year.trim() : undefined,
          level: details.level,
          faculty: details.faculty,
          subject: details.subject.trim(),
          board: details.board.trim(),
          language: details.language.trim(),
          exam_type:
            kind === "past-questions" ? details.examType.trim() : undefined,
          difficulty:
            kind === "model-questions" ? details.difficulty : undefined,
          academic_year:
            kind === "syllabus" ? details.academicYear.trim() : undefined,
          pages: Number(details.pages) || 0,
          exam_minutes:
            kind === "model-questions"
              ? Number(details.examMinutes) || 0
              : undefined,
        });
      } else {
        if (!file) return;
        const form = buildStudyResourceUploadFormData({
          file,
          title: details.title,
          type: kind,
          year: kind === "past-questions" ? details.year : undefined,
          description: details.description,
          facets: facetsOf(),
        });
        saved = await studyResourcesApi.submitStudyResource(form);
      }
      onSaved(saved);
      setStep(4);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (step === 2 && !valid) {
      setTouched(true);
      return;
    }
    if (step === 3) {
      void submit();
      return;
    }
    if (step === 4) {
      onClose();
      return;
    }
    // Editing has no file step, so the details step is the first one.
    setStep(step + 1);
  };
  const back = () =>
    step === (isEdit ? 2 : 1) ? onClose() : setStep(step - 1);
  const nextDisabled = busy || (step === 1 && !file) || (step === 3 && !agree);
  const nextLabel =
    step === 3
      ? busy
        ? "Submitting…"
        : isEdit
          ? "Save changes"
          : "Submit for review"
      : step === 4
        ? "Done"
        : "Continue";
  const hint =
    step === 1 && !file
      ? "Choose a file to continue"
      : step === 2 && touched && !valid
        ? "* Required fields"
        : step === 3 && !agree
          ? "Tick the box to submit"
          : "";

  const err = (key: string) => (touched && errors[key] ? errors[key] : "");
  const fieldClass = (key: string) =>
    `${FIELD} ${err(key) ? "border-red-500" : "border-[#CDD2E4]"}`;
  const labelCls = "mb-1 block text-[13px] font-semibold text-[#0B1035]";
  const errText = (k: string) =>
    err(k) ? (
      <p className="m-0 mt-1 text-xs font-medium text-red-600">{err(k)}</p>
    ) : null;

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy={`${uid}-title`}
      describedBy={`${uid}-desc`}
      size="md"
      panelClassName="max-h-[90vh] overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id={`${uid}-title`}
            className="m-0 text-lg font-bold text-[#0B1035]"
          >
            {step === 4
              ? "Upload complete"
              : isEdit
                ? "Edit details"
                : cfg.heading}
          </h2>
          <p
            id={`${uid}-desc`}
            className="m-0 mt-0.5 text-[13px] text-[#5B6178]"
          >
            {step === 4 ? "Thanks for sharing with other students." : cfg.sub}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#5B6178] hover:bg-[#EEF0F8]"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {step < 4 && (
        <ol className="m-0 mt-4 flex list-none gap-2 p-0" aria-label="Progress">
          {STEP_LABELS.map((label, i) => {
            const n = i + 1;
            const skipped = isEdit && n === 1;
            const state = n === step ? "current" : n < step ? "done" : "todo";
            return (
              <li
                key={label}
                aria-current={state === "current" ? "step" : undefined}
                className={`flex flex-1 items-center gap-2 text-[13px] font-semibold ${
                  skipped ? "opacity-40" : ""
                } ${state === "todo" ? "text-[#5B6178]" : "text-[#2433F5]"}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    state === "todo"
                      ? "bg-[#EEF0F8] text-[#5B6178]"
                      : "bg-[#2433F5] text-white"
                  }`}
                >
                  {n}
                </span>
                {label}
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-5">
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                takeFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center gap-2 rounded-[14px] border-2 border-dashed px-4 py-8 text-center ${
                dragging
                  ? "border-[#2433F5] bg-[#ECEEFF]"
                  : "border-[#CDD2E4] bg-[#F6F7FB]"
              }`}
            >
              <UploadCloud
                size={28}
                className="text-[#2433F5]"
                aria-hidden="true"
              />
              <p className="m-0 text-sm font-semibold text-[#0B1035]">
                Drag and drop your file here
              </p>
              <p className="m-0 text-[13px] text-[#5B6178]">
                or{" "}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="border-0 bg-transparent p-0 font-semibold text-[#2433F5] underline"
                >
                  browse your files
                </button>
              </p>
              <p className="m-0 text-xs text-[#5B6178]">{cfg.fileNote}</p>
              <input
                ref={inputRef}
                type="file"
                accept={cfg.accept}
                className="sr-only"
                aria-label="Choose a file to upload"
                onChange={(e) => takeFile(e.target.files?.[0])}
              />
            </div>
            {fileError && (
              <p role="alert" className="m-0 text-sm font-medium text-red-600">
                {fileError}
              </p>
            )}
            {file && (
              <div className="flex items-center gap-3 rounded-[10px] border border-[#E4E7F2] p-3">
                <FileText
                  size={20}
                  className="shrink-0 text-[#2433F5]"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#0B1035]">
                  {file.name}
                </span>
                <span className="text-xs text-[#5B6178]">
                  {sizeLabel(file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="border-0 bg-transparent px-1 text-xs font-semibold text-[#5B6178] underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor={`${uid}-title-in`}>
                Title *
              </label>
              <input
                id={`${uid}-title-in`}
                className={fieldClass("title")}
                value={details.title}
                maxLength={90}
                onChange={(e) => set("title", e.target.value)}
              />
              {errText("title")}
            </div>
            <div>
              <label className={labelCls} htmlFor={`${uid}-level`}>
                Level *
              </label>
              <select
                id={`${uid}-level`}
                className={fieldClass("level")}
                value={details.level}
                onChange={(e) => set("level", e.target.value)}
              >
                <option value="">Choose a level</option>
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              {errText("level")}
            </div>
            <div>
              <label className={labelCls} htmlFor={`${uid}-faculty`}>
                Faculty *
              </label>
              <select
                id={`${uid}-faculty`}
                className={fieldClass("faculty")}
                value={details.faculty}
                onChange={(e) => set("faculty", e.target.value)}
              >
                <option value="">Choose a faculty</option>
                {FACULTIES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              {errText("faculty")}
            </div>
            <div>
              <label className={labelCls} htmlFor={`${uid}-subject`}>
                Subject *
              </label>
              <input
                id={`${uid}-subject`}
                className={fieldClass("subject")}
                value={details.subject}
                maxLength={80}
                onChange={(e) => set("subject", e.target.value)}
              />
              {errText("subject")}
            </div>
            <div>
              <label className={labelCls} htmlFor={`${uid}-board`}>
                Board / University *
              </label>
              <select
                id={`${uid}-board`}
                className={fieldClass("board")}
                value={details.board}
                onChange={(e) => set("board", e.target.value)}
              >
                <option value="">Choose a board</option>
                {withCurrent(BOARDS, details.board).map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              {errText("board")}
            </div>
            <div>
              <label className={labelCls} htmlFor={`${uid}-lang`}>
                Language
              </label>
              <input
                id={`${uid}-lang`}
                className={fieldClass("language")}
                value={details.language}
                maxLength={40}
                onChange={(e) => set("language", e.target.value)}
              />
            </div>
            {kind !== "video-lectures" && (
              <div>
                <label className={labelCls} htmlFor={`${uid}-pages`}>
                  Pages
                </label>
                <input
                  id={`${uid}-pages`}
                  type="number"
                  min={0}
                  className={fieldClass("pages")}
                  value={details.pages}
                  onChange={(e) => set("pages", e.target.value)}
                />
              </div>
            )}
            {kind === "past-questions" && (
              <>
                <div>
                  <label className={labelCls} htmlFor={`${uid}-year`}>
                    Exam year *
                  </label>
                  <select
                    id={`${uid}-year`}
                    className={fieldClass("year")}
                    value={details.year}
                    onChange={(e) => set("year", e.target.value)}
                  >
                    <option value="">Choose a year</option>
                    {withCurrent(examYears(), details.year).map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                  {errText("year")}
                </div>
                <div>
                  <label className={labelCls} htmlFor={`${uid}-etype`}>
                    Exam type *
                  </label>
                  <input
                    id={`${uid}-etype`}
                    className={fieldClass("examType")}
                    value={details.examType}
                    maxLength={40}
                    placeholder="e.g. Final, Board"
                    onChange={(e) => set("examType", e.target.value)}
                  />
                  {errText("examType")}
                </div>
              </>
            )}
            {kind === "model-questions" && (
              <>
                <div>
                  <label className={labelCls} htmlFor={`${uid}-mins`}>
                    Time allowed (minutes) *
                  </label>
                  <input
                    id={`${uid}-mins`}
                    type="number"
                    min={1}
                    className={fieldClass("examMinutes")}
                    value={details.examMinutes}
                    onChange={(e) => set("examMinutes", e.target.value)}
                  />
                  {errText("examMinutes")}
                </div>
                <div>
                  <label className={labelCls} htmlFor={`${uid}-diff`}>
                    Difficulty *
                  </label>
                  <select
                    id={`${uid}-diff`}
                    className={fieldClass("difficulty")}
                    value={details.difficulty}
                    onChange={(e) => set("difficulty", e.target.value)}
                  >
                    <option value="">Choose</option>
                    {DIFFICULTIES.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                  {errText("difficulty")}
                </div>
              </>
            )}
            {kind === "syllabus" && (
              <div>
                <label className={labelCls} htmlFor={`${uid}-acy`}>
                  Academic year *
                </label>
                <input
                  id={`${uid}-acy`}
                  className={fieldClass("academicYear")}
                  value={details.academicYear}
                  maxLength={20}
                  placeholder="e.g. 2025/26"
                  onChange={(e) => set("academicYear", e.target.value)}
                />
                {errText("academicYear")}
              </div>
            )}
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor={`${uid}-desc-in`}>
                {cfg.descLabel}
              </label>
              <textarea
                id={`${uid}-desc-in`}
                rows={3}
                maxLength={200}
                value={details.description}
                placeholder={cfg.descPlaceholder}
                onChange={(e) => set("description", e.target.value)}
                className="w-full resize-y rounded-lg border border-[#CDD2E4] p-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
              />
              <span className="block text-right text-xs text-[#5B6178]">
                {details.description.length}/200
              </span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[10px] bg-[#F6F7FB] p-4 text-sm">
              {[
                ["File", file?.name ?? editing?.file_name ?? ""],
                ["Title", details.title.trim()],
                ["Level", `${details.level} · ${details.faculty}`],
                ["Subject", details.subject.trim()],
                ["Board", details.board.trim()],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt className="text-[#5B6178]">{k}</dt>
                    <dd className="m-0 min-w-0 truncate font-semibold text-[#0B1035]">
                      {v}
                    </dd>
                  </React.Fragment>
                ))}
            </dl>
            <p className="m-0 text-[13px] leading-relaxed text-[#5B6178]">
              A moderator checks every upload before it goes live. You&apos;ll
              see its status on your card.
            </p>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#2E3450]">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#2433F5]"
              />
              I own this material or have permission to share it, and I agree it
              can be reviewed and published on StudSphere.
            </label>
            {submitError && (
              <p role="alert" className="m-0 text-sm font-medium text-red-600">
                {submitError}
              </p>
            )}
          </div>
        )}

        {step === 4 && (
          <div
            className="flex flex-col items-center gap-3 py-4 text-center"
            role="status"
          >
            <CheckCircle2
              size={40}
              className="text-[#15803D]"
              aria-hidden="true"
            />
            <h3 className="m-0 text-lg font-bold text-[#0B1035]">
              {isEdit ? "Your changes were saved" : cfg.doneTitle}
            </h3>
            <p className="m-0 max-w-sm text-sm text-[#5B6178]">
              &ldquo;{details.title.trim()}&rdquo; is in review. Once it&apos;s
              approved, students can find it under {cfg.pageLabel}.
            </p>
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
              In review
            </span>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-[#E4E7F2] pt-4">
        <span className="mr-auto text-[13px] text-[#5B6178]" aria-live="polite">
          {hint}
        </span>
        {step !== 4 && (
          <button
            type="button"
            onClick={back}
            className="h-12 rounded-[10px] border border-[#CDD2E4] bg-white px-4 text-[15px] font-semibold text-[#0B1035]"
          >
            {step === (isEdit ? 2 : 1) ? "Cancel" : "Back"}
          </button>
        )}
        <button
          type="button"
          onClick={next}
          disabled={nextDisabled}
          className="h-12 rounded-[10px] bg-[#2433F5] px-5 text-[15px] font-semibold text-white hover:bg-[#1726C4] disabled:cursor-not-allowed disabled:bg-[#CDD2E4]"
        >
          {nextLabel}
        </button>
      </div>
    </Modal>
  );
}
