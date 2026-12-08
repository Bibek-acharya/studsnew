"use client";

import React from "react";
import {
  DIFFICULTIES,
  FACULTIES,
  LEVELS,
} from "@/services/catalogFacets";

/** The catalogue facets an admin can tag a resource with, as form strings. */
export interface FacetFormValues {
  level: string;
  faculty: string;
  subject: string;
  board: string;
  language: string;
  exam_type: string;
  difficulty: string;
  academic_year: string;
  pages: string;
  exam_minutes: string;
}

export const EMPTY_FACET_VALUES: FacetFormValues = {
  level: "",
  faculty: "",
  subject: "",
  board: "",
  language: "",
  exam_type: "",
  difficulty: "",
  academic_year: "",
  pages: "",
  exam_minutes: "",
};

const TEXT_KEYS = [
  "level",
  "faculty",
  "subject",
  "board",
  "language",
  "exam_type",
  "difficulty",
  "academic_year",
] as const;

/** Form values from a stored resource, for the edit form. */
export function facetValuesOf(
  resource: Partial<Record<keyof FacetFormValues, string | number | undefined>>,
): FacetFormValues {
  const out = { ...EMPTY_FACET_VALUES };
  TEXT_KEYS.forEach((key) => {
    out[key] = String(resource[key] ?? "");
  });
  out.pages = resource.pages ? String(resource.pages) : "";
  out.exam_minutes = resource.exam_minutes ? String(resource.exam_minutes) : "";
  return out;
}

/** The fields that changed, in the shape the update endpoint takes. */
export function facetPatch(
  next: FacetFormValues,
  current: FacetFormValues,
): Record<string, string | number> {
  const patch: Record<string, string | number> = {};
  TEXT_KEYS.forEach((key) => {
    if (next[key].trim() !== current[key].trim()) patch[key] = next[key].trim();
  });
  (["pages", "exam_minutes"] as const).forEach((key) => {
    if (next[key].trim() !== current[key].trim()) {
      patch[key] = Math.max(0, Math.round(Number(next[key]) || 0));
    }
  });
  return patch;
}

interface Props {
  values: FacetFormValues;
  onChange: (field: keyof FacetFormValues, value: string) => void;
  inputClass: string;
  /** Which resource type is being edited; shows only the fields that apply. */
  resourceType: string;
}

/**
 * Level, faculty, subject and the rest. Level, faculty and difficulty are the
 * closed lists the backend validates; the others are free labels.
 */
export default function StudyResourceFacetFields({
  values,
  onChange,
  inputClass,
  resourceType,
}: Props) {
  const label = "mb-1 block text-xs font-medium text-gray-600";
  const text = (field: keyof FacetFormValues, title: string, ph = "") => (
    <div>
      <label className={label}>{title}</label>
      <input
        type="text"
        value={values[field]}
        maxLength={80}
        onChange={(e) => onChange(field, e.target.value)}
        className={inputClass}
        placeholder={ph}
      />
    </div>
  );
  const select = (
    field: keyof FacetFormValues,
    title: string,
    options: readonly string[],
  ) => (
    <div>
      <label className={label}>{title}</label>
      <select
        value={values[field]}
        onChange={(e) => onChange(field, e.target.value)}
        className={inputClass}
      >
        <option value="">Not set</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
  const number = (field: keyof FacetFormValues, title: string) => (
    <div>
      <label className={label}>{title}</label>
      <input
        type="number"
        min={0}
        value={values[field]}
        onChange={(e) => onChange(field, e.target.value)}
        className={inputClass}
      />
    </div>
  );

  return (
    <>
      {select("level", "Level / Class", LEVELS)}
      {select("faculty", "Faculty", FACULTIES)}
      {text("subject", "Subject", "e.g. Physics")}
      {text("board", "Board / University", "e.g. NEB, TU")}
      {text("language", "Language", "e.g. English")}
      {resourceType === "past-questions" &&
        text("exam_type", "Exam type", "e.g. Final, Board")}
      {resourceType === "model-questions" && (
        <>
          {select("difficulty", "Difficulty", DIFFICULTIES)}
          {number("exam_minutes", "Exam duration (minutes)")}
        </>
      )}
      {resourceType === "syllabus" &&
        text("academic_year", "Academic year", "e.g. 2025/26")}
      {resourceType !== "video-lectures" && number("pages", "Pages")}
    </>
  );
}
