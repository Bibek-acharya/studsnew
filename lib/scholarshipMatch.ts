import type { ProfileContextResponse } from "@/services/profile.api";

const LEVELS: [RegExp, string][] = [
  [/master|phd|post ?grad|doctor/i, "postgraduate"],
  [/bachelor|under ?grad/i, "undergraduate"],
  [/diploma|ctevt/i, "diploma"],
  [/see|slc|\+2|a[ -]?level|high school/i, "high_school"],
];

// Keys are the recommender's field-of-study codes.
const FIELDS: [RegExp, string][] = [
  [/computer|information tech|\bit\b|software|data|artificial/i, "cs"],
  [/business|manage|commerce|finance|account|econom|market|bba|mba/i, "business"],
  [/engineer|architect/i, "engineering"],
  [/medic|health|nurs|pharma|dent|mbbs/i, "medicine"],
  [/\blaw\b|legal|llb|politic/i, "law"],
  [/art|human|social|design|educat|psycholog|music/i, "arts"],
];

const match = (table: [RegExp, string][], text: string) => table.find(([re]) => re.test(text))?.[1];

/** Builds the recommender request from a student's profile; null when there is too little to match on. */
export function recommendRequest(
  context: ProfileContextResponse,
  user: { gender?: string; address?: string } = {},
) {
  const prefs = (context.preferences?.preferences || {}) as Record<string, unknown>;
  const text = (key: string) => (typeof prefs[key] === "string" ? (prefs[key] as string) : "");
  const entries = context.educationEntries || [];
  const latest = entries[entries.length - 1];
  const graded = [...entries].reverse().find((e) => e.grade);

  // What they want to study next beats what they last studied.
  const educationLevel = match(LEVELS, text("target_level")) || match(LEVELS, latest?.level || "") || "";
  const field = text("preferred_field") || latest?.stream || "";
  if (!educationLevel && !field) return null;

  let address: { province?: string; district?: string } = {};
  try {
    address = JSON.parse(user.address || "{}") || {};
  } catch {}

  return {
    educationLevel,
    studyMode: "",
    academicScoreType: graded ? (graded.gradingSystem === "percentage" ? "percentage" : "gpa") : "",
    academicScore: graded?.grade || "",
    fieldOfStudy: match(FIELDS, field) || field,
    // The profile doesn't ask these; "no" would rank down scholarships that need them.
    willingEssay: "yes",
    willingInterview: "yes",
    willingGpa: "yes",
    province: text("preferred_province") || address.province || "",
    district: text("preferred_district") || address.district || "",
    studyLocation: "",
    category: "",
    gender: (user.gender || "").toLowerCase(),
    income: "",
    talents: [],
    achievements: [],
    involvement: [],
  };
}
