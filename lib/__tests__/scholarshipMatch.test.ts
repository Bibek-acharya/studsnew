import { recommendRequest } from "../scholarshipMatch";

const context = (preferences: Record<string, unknown>, educationEntries: any[] = []) => ({
  educationEntries,
  preferences: { role: "student", preferences },
  bookmarkedFields: [],
});

test("an empty profile gives no request", () => {
  expect(recommendRequest(context({}))).toBeNull();
});

test("target level and field win over past study; grade and address carry over", () => {
  const req = recommendRequest(
    context({ target_level: "Bachelor", preferred_field: "Computer Science" }, [
      { level: "+2", stream: "Management", grade: "3.4", gradingSystem: "gpa", institutionName: "" },
    ]),
    { gender: "Female", address: '{"province":"Bagmati","district":"Kathmandu"}' },
  );
  expect(req).toMatchObject({
    level: "Bachelor",
    field: "it",
    gpa: 3.4,
    province: "Bagmati",
    groups: ["women"],
  });
});

test("a percentage is not sent as a GPA", () => {
  const entry = { level: "Bachelor", stream: "Science", grade: "72", gradingSystem: "percentage", institutionName: "" };
  expect(recommendRequest(context({}, [entry]))).toMatchObject({ level: "Bachelor", field: "sci", gpa: 0 });
});
