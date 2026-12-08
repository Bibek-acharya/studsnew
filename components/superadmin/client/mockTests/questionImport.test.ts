import { appendImportedQuestions, createDraftTest, toPayload } from "./questionEditorState";

test("imported questions become editable drafts after the existing ones", () => {
  const draft = createDraftTest({ title: "T" });
  const next = appendImportedQuestions(draft, [
    {
      question_text: "2+2?",
      explanation: "sum",
      topic: "Arithmetic",
      options: [
        { option_text: "3", is_correct: false },
        { option_text: "4", is_correct: true },
      ],
    },
  ]);
  expect(next.questions).toHaveLength(1);
  const payload = toPayload(next);
  expect(payload.questions[0]).toMatchObject({ question_text: "2+2?", topic: "Arithmetic" });
  expect(payload.questions[0].options.map((o) => o.is_correct)).toEqual([false, true]);
});
