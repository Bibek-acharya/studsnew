import type {
  MockTestQuestion,
  MockTestQuestionResult,
} from "@/services/mockTestsApi";

export const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];

/** One answer line on the result page. */
export interface ReviewAnswer {
  /** Stable React key: the student's pick, or the key's own row. */
  key: "selected" | "correct";
  label: string;
  optionText: string;
  tone: "correct" | "incorrect";
}

/**
 * Lettered option text ("B. Newton") for an id on this paper, or null when the id is absent or no
 * longer part of the paper. Null rather than a placeholder, so a stale id is
 * skipped instead of printed as a bare number.
 */
function optionText(
  question: MockTestQuestion,
  optionId?: number,
): string | null {
  if (!optionId) return null;
  const index = question.options.findIndex((item) => item.id === optionId);
  const text = question.options[index]?.option_text?.trim();
  return text ? `${OPTION_LABELS[index] ?? index + 1}. ${text}` : null;
}

/**
 * Resolve one graded result into the answer rows the review card renders.
 *
 * - Correct: one green row naming the student's answer, because the correct
 *   answer is the answer they gave.
 * - Incorrect: their pick in red, then the correct option in green.
 * - Nothing recorded (an attempt stored before these fields existed) or ids
 *   that no longer resolve: no rows. The card still shows the verdict.
 */
export function reviewAnswers(
  question: MockTestQuestion,
  item?: MockTestQuestionResult,
): ReviewAnswer[] {
  if (!item) return [];

  const selected = optionText(question, item.selected_option_id);
  const correct = optionText(question, item.correct_option_id);

  if (item.is_correct) {
    const text = selected ?? correct;
    return text
      ? [
          {
            key: "selected",
            label: "Your answer (correct)",
            optionText: text,
            tone: "correct",
          },
        ]
      : [];
  }

  const rows: ReviewAnswer[] = [];
  if (selected) {
    rows.push({
      key: "selected",
      label: "Your answer",
      optionText: selected,
      tone: "incorrect",
    });
  }
  if (correct && item.correct_option_id !== item.selected_option_id) {
    rows.push({
      key: "correct",
      label: "Correct answer",
      optionText: correct,
      tone: "correct",
    });
  }
  return rows;
}
