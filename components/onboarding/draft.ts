import { ONBOARDING_DRAFT_KEY } from "@/services/authSession";
import type { Answers } from "./questions";

/** Kept in this browser so a student can close the page and continue later; cleared on logout. */
export type OnboardingDraft = { card: number; status: string; answers: Answers };

export function readDraft(): OnboardingDraft | null {
  try {
    return JSON.parse(localStorage.getItem(ONBOARDING_DRAFT_KEY) || "null");
  } catch {
    return null;
  }
}

export function writeDraft(draft: OnboardingDraft) {
  try {
    localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage blocked or full: the flow still works, it just can't be resumed.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(ONBOARDING_DRAFT_KEY);
  } catch {}
}
