import type { ScholarshipRecommendRequest } from "@/services/api";
import type { ProfileContextResponse } from "@/services/profile.api";

const LEVELS: [RegExp, string][] = [
  [/master|phd|post ?grad|doctor/i, "Master"],
  [/bachelor|under ?grad/i, "Bachelor"],
  [/see|slc|\+2|a[ -]?level|high school/i, "+2"],
];

// The recommender's course codes.
const FIELDS: [RegExp, string][] = [
  [/computer|information tech|\bit\b|software|data|artificial/i, "it"],
  [/business|manage|commerce|finance|account|econom|market|bba|mba/i, "mgmt"],
  [/engineer|architect/i, "eng"],
  [/medic|health|nurs|pharma|dent|mbbs/i, "health"],
  [/\blaw\b|legal|llb/i, "law"],
  [/journalis|media|mass comm/i, "media"],
  [/educat|teach/i, "edu"],
  [/art|human|social|politic|design|psycholog|music/i, "hum"],
  [/scien|physics|chemis|biolog|math|agricult|forest/i, "sci"],
];

const match = (table: [RegExp, string][], text: string) => table.find(([re]) => re.test(text))?.[1];

/** Builds the recommender request from a student's profile; null when there is too little to match on. */
export function recommendRequest(
  context: ProfileContextResponse,
  user: { gender?: string; address?: string } = {},
): ScholarshipRecommendRequest | null {
  const prefs = (context.preferences?.preferences || {}) as Record<string, unknown>;
  const text = (key: string) => (typeof prefs[key] === "string" ? (prefs[key] as string) : "");
  const entries = context.educationEntries || [];
  const latest = entries[entries.length - 1];
  const graded = [...entries].reverse().find((e) => e.grade);

  // What they want to study next beats what they last studied.
  const level = match(LEVELS, text("target_level")) || match(LEVELS, latest?.level || "") || "";
  const field = text("preferred_field") || latest?.stream || "";
  if (!level && !field) return null;

  let address: { province?: string } = {};
  try {
    address = JSON.parse(user.address || "{}") || {};
  } catch {}

  return {
    level,
    field: match(FIELDS, field) || "",
    // Boards convert percentages in different ways, so only a GPA is compared.
    gpa: graded && graded.gradingSystem !== "percentage" ? Number(graded.grade) || 0 : 0,
    province: text("preferred_province") || address.province || "",
    groups: (user.gender || "").toLowerCase() === "female" ? ["women"] : [],
    // The profile doesn't ask this; leaving it out would rank down scholarships that need them.
    will: ["entrance", "interview", "essay"],
    // Nor these. An empty answer never rules a scholarship out.
    study: "", countries: [], stage: "", school: "", work: "", age: "", income: "", passport: "", english: "", gap: "", done: [],
  };
}
