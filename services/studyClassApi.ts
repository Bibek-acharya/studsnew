import { apiRequest } from "./api";

export interface StudyClass {
  level: string;
  faculty: string;
}

/** The classes the picker offers, as "Level · Faculty" (same list as the design). */
export const CLASS_OPTIONS: string[] = [
  "Grade 10 (SEE) · School",
  ...["Grade 11", "Grade 12"].flatMap((l) =>
    ["Science", "Management", "Humanities", "Education"].map((f) => `${l} · ${f}`),
  ),
  ...["Bachelor"].flatMap((l) =>
    ["Science", "Management", "Humanities", "Education", "Engineering", "Medicine & Health", "Law", "IT & Computing", "Agriculture & Forestry"].map((f) => `${l} · ${f}`),
  ),
  ...["Master"].flatMap((l) =>
    ["Science", "Management", "Humanities", "Education", "Engineering", "Medicine & Health", "Law", "IT & Computing"].map((f) => `${l} · ${f}`),
  ),
  ...["PhD"].flatMap((l) =>
    ["Science", "Management", "Humanities", "Education", "Engineering", "Medicine & Health", "Law"].map((f) => `${l} · ${f}`),
  ),
];

export function classLabel(c: StudyClass): string {
  return c.level && c.faculty ? `${c.level} · ${c.faculty}` : "";
}

export function parseClassLabel(label: string): StudyClass {
  const [level = "", faculty = ""] = label.split(" · ");
  return label ? { level, faculty } : { level: "", faculty: "" };
}

function read(res: unknown): StudyClass {
  const d = ((res as { data?: Partial<StudyClass> })?.data ?? {}) as Partial<StudyClass>;
  return { level: d.level ?? "", faculty: d.faculty ?? "" };
}

export const studyClassApi = {
  async get(): Promise<StudyClass> {
    return read(await apiRequest<unknown>("/api/v1/user/study-class"));
  },
  async set(c: StudyClass): Promise<StudyClass> {
    return read(
      await apiRequest<unknown>("/api/v1/user/study-class", {
        method: "PUT",
        body: JSON.stringify(c),
      }),
    );
  },
};
