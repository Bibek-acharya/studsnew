"use client";

import React, { useId, useState } from "react";
import { Download, FileUp } from "lucide-react";
import {
  mockTestsApi,
  type AdminMockTestQuestion,
} from "@/services/mockTestsApi";

/** The template the importer expects: header row plus two example rows. */
export const QUESTION_CSV_TEMPLATE =
  "question,option_a,option_b,option_c,option_d,answer,topic,explanation\n" +
  "What is 2 + 2?,3,4,5,6,B,Arithmetic,Adding two and two gives four\n" +
  "Which is the capital of Nepal?,Pokhara,Kathmandu,,,B,Geography,\n";

interface Props {
  onImported: (questions: AdminMockTestQuestion[]) => void;
}

/**
 * Upload a CSV question bank. The server parses and validates it and reports
 * problem rows; the good questions land in the draft below, where they can be
 * edited before the test is saved.
 */
export default function QuestionImportPanel({ onImported }: Props) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const [rowErrors, setRowErrors] = useState<
    { row: number; message: string }[]
  >([]);

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(QUESTION_CSV_TEMPLATE)}`;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMessage(null);
    setRowErrors([]);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setMessage({
        tone: "error",
        text: "Use a CSV file. In Excel or Sheets, choose Save as / Download as CSV.",
      });
      return;
    }
    setBusy(true);
    try {
      const result = await mockTestsApi.importQuestions(file);
      setRowErrors(result.errors);
      if (result.questions.length > 0) {
        onImported(result.questions);
      }
      setMessage(
        result.questions.length > 0
          ? {
              tone: "ok",
              text:
                `Added ${result.questions.length} question${result.questions.length === 1 ? "" : "s"}` +
                (result.skipped > 0
                  ? `; ${result.skipped} row${result.skipped === 1 ? "" : "s"} skipped.`
                  : "."),
            }
          : {
              tone: "error",
              text: "No questions could be read from that file.",
            },
      );
    } catch (err) {
      setMessage({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not read the file",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-3 rounded-md border border-dashed border-gray-300 bg-gray-50 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <FileUp size={18} className="text-blue-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-sm font-semibold text-gray-800">
            Upload a question file
          </p>
          <p className="m-0 text-xs text-gray-500">
            CSV · one question per row with options A–D and the answer letter.
            Up to 500 questions.
          </p>
        </div>
        <label
          htmlFor={inputId}
          className={`inline-flex cursor-pointer items-center rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 ${
            busy ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {busy ? "Reading…" : "Choose file"}
        </label>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={pick}
        />
        <a
          href={templateHref}
          download="mock-test-questions-template.csv"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <Download size={14} aria-hidden="true" />
          Download the CSV template
        </a>
      </div>
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`m-0 mt-3 text-sm font-medium ${message.tone === "error" ? "text-red-600" : "text-green-700"}`}
        >
          {message.text}
        </p>
      )}
      {rowErrors.length > 0 && (
        <ul className="m-0 mt-2 max-h-32 list-none overflow-y-auto p-0 text-xs text-red-600">
          {rowErrors.map((e) => (
            <li key={`${e.row}-${e.message}`}>
              Row {e.row}: {e.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
