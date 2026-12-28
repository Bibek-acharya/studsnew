import { reviewAnswers } from "@/components/studyResources/mockTests/reviewAnswers";
import type { MockTestQuestion } from "@/services/mockTestsApi";

/**
 * The review rows for one graded question.
 *
 * The first row is always what the student picked; the correct option is a
 * second row ONLY when they were wrong. A student who got it right reads one
 * answer, not the same answer twice under two labels.
 */

const question: MockTestQuestion = {
  id: 11,
  question_text: "What is 2 + 2?",
  topic: "",
  options: [
    { id: 101, option_text: "3" },
    { id: 102, option_text: "4" },
  ],
};

test("a correct answer renders as a single row", () => {
  expect(
    reviewAnswers(question, {
      question_id: 11,
      is_correct: true,
      selected_option_id: 102,
      correct_option_id: 102,
    }),
  ).toEqual([
    {
      key: "selected",
      label: "Your answer (correct)",
      optionText: "B. 4",
      tone: "correct",
    },
  ]);
});

test("a wrong answer renders the picked option and the right one", () => {
  expect(
    reviewAnswers(question, {
      question_id: 11,
      is_correct: false,
      selected_option_id: 101,
      correct_option_id: 102,
    }),
  ).toEqual([
    { key: "selected", label: "Your answer", optionText: "A. 3", tone: "incorrect" },
    { key: "correct", label: "Correct answer", optionText: "B. 4", tone: "correct" },
  ]);
});

test("an attempt stored before the review fields renders no rows", () => {
  expect(
    reviewAnswers(question, { question_id: 11, is_correct: false }),
  ).toEqual([]);
});

test("an option id that is not on the paper is skipped, not printed as a number", () => {
  expect(
    reviewAnswers(question, {
      question_id: 11,
      is_correct: false,
      selected_option_id: 999,
      correct_option_id: 102,
    }),
  ).toEqual([
    { key: "correct", label: "Correct answer", optionText: "B. 4", tone: "correct" },
  ]);
});
