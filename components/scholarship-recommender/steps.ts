import type { Option, Question as AnyQuestion, Step as AnyStep } from "@/components/college-recommender/steps";
import { NEPAL_PROVINCES } from "@/lib/location-data";
import type { ScholarshipRecommendRequest } from "@/services/api";

export interface Answers {
  level: "" | "+2" | "Bachelor" | "Master";
  study: string;
  countries: string[];
  stage: string;
  school: string;
  work: string;
  field: string;
  gpa: string;
  province: string;
  age: string;
  income: string;
  groups: string[];
  passport: string;
  english: string;
  gap: string;
  will: string[];
  done: string[];
}
type Question = AnyQuestion<Answers>;

export const START: Answers = {
  level: "", study: "", countries: [], stage: "", school: "", work: "", field: "", gpa: "", province: "", age: "",
  income: "", groups: [], passport: "", english: "", gap: "", will: [], done: [],
};

/** Answers that stop making sense when an earlier one changes. */
const ABROAD: (keyof Answers)[] = ["countries", "age", "passport", "english", "gap", "done"];
const RESET: Partial<Record<keyof Answers, (keyof Answers)[]>> = {
  level: ["study", "stage", "work", "field", "gpa", ...ABROAD],
  study: ABROAD,
};

export function answer<K extends keyof Answers>(answers: Answers, id: K, value: Answers[K]): Answers {
  if (answers[id] === value) return answers;
  const next = { ...answers, [id]: value };
  for (const key of RESET[id] ?? []) Object.assign(next, { [key]: START[key] });
  return next;
}

export const mayGoAbroad = ({ level, study }: Answers) => level !== "+2" && (study === "abroad" || study === "both");

const o = (value: string, label: string): Option => ({ value, label });
const same = (...names: string[]) => names.map((name) => o(name, name));
const NOT_SURE = o("any", "Not sure yet");

const STUDY = [o("nepal", "Nepal"), o("abroad", "Abroad"), o("both", "Either one")];
// Spelled as `countryRules` in the backend's scholarship recommender.
const COUNTRIES = {
  Bachelor: same("India", "China", "Japan", "South Korea", "Bangladesh", "Türkiye", "USA"),
  Master: same("India", "China", "Japan", "South Korea", "Türkiye", "USA", "UK", "Australia", "Germany", "Europe"),
};
const STAGES = {
  "+2": [o("new", "I have not joined yet"), o("first", "In Class 11"), o("later", "In Class 12")],
  Bachelor: [o("new", "I have not joined yet"), o("first", "In first year"), o("later", "In second year or later")],
  Master: [o("new", "I have not joined yet"), o("first", "In first year"), o("later", "In final year")],
};
const SCHOOLS = [o("public", "Community or government"), o("private", "Private")];
const WORK = [o("0", "Less than 2 years"), o("2", "2 years"), o("3", "3 years or more")];
export const FIELDS = {
  "+2": [NOT_SURE, o("sci", "Science"), o("mgmt", "Management"), o("hum", "Humanities"), o("law", "Law")],
  Bachelor: [
    o("it", "IT and Computing"), o("eng", "Engineering"), o("mgmt", "Management"), o("health", "Medicine and Health"),
    o("sci", "Science"), o("law", "Law"), o("media", "Journalism"), o("hum", "Humanities and Design"), NOT_SURE,
  ],
  Master: [
    o("it", "IT and Computing"), o("eng", "Engineering"), o("sci", "Science"), o("mgmt", "Management"),
    o("edu", "Education"), o("hum", "Social sciences"), NOT_SURE,
  ],
};
const AGES = [o("u21", "Under 21"), o("u25", "21 to 24"), o("u30", "25 to 29"), o("u35", "30 to 34"), o("o35", "35 or above")];
const INCOMES = [
  o("low", "Below Rs 2 lakh"), o("mid", "Rs 2 to 5 lakh"), o("up", "Rs 5 to 10 lakh"), o("high", "Above Rs 10 lakh"),
];
const GROUPS = [
  o("women", "Woman"), o("dalit", "Dalit"), o("janajati", "Janajati"), o("madhesi", "Madhesi"), o("muslim", "Muslim"),
  o("remote", "From a remote area"), o("disability", "Person with disability"),
  o("martyr", "Child of a martyr or conflict victim"), o("migrant", "Parent died, was disabled or fell ill on foreign work"),
];
const PASSPORT = [o("yes", "I have it"), o("no", "Not yet")];
const ENGLISH = [o("have", "I have a score"), o("can", "I can take the test"), o("no", "Not now")];
const GAPS = [
  o("g1", "Less than 2 years ago"), o("g4", "2 to 4 years ago"), o("g6", "5 to 6 years ago"), o("g7", "More than 6 years ago"),
];
const WILL = [o("entrance", "Sit an entrance exam"), o("interview", "Go to an interview"), o("essay", "Write an essay or study plan")];
const DONE = [o("leader", "A student leader"), o("service", "A community volunteer")];

const LEVEL_PICTURES: Record<string, string> = { "+2": "book-reading", Master: "star-prize-reward" };
const FIELD_PICTURES: Record<string, string> = {
  it: "relax-work", eng: "puzzle-construct", mgmt: "business-presentation", edu: "business-presentation", sci: "ecology-tree",
  law: "working-laptop", health: "love-heart", media: "newspaper-reading", hum: "book-reading",
};

const when = (shown: boolean, ...questions: Question[]) => (shown ? questions : []);
const labelOf = (options: Option[], value: string) => options.find((option) => option.value === value)?.label ?? "";
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export const placeName = (a: Answers) => {
  if (a.level === "+2" || a.study === "nepal") return "Nepal";
  const abroad = a.countries.join(", ") || "Abroad";
  return a.study === "both" ? `Nepal or ${a.countries.join(", ") || "abroad"}` : abroad;
};

export function stepsFor(a: Answers): AnyStep<Answers>[] {
  const level = a.level || "Bachelor";
  const plusTwo = level === "+2";
  const master = level === "Master";
  const abroad = mayGoAbroad(a);
  const provinces = NEPAL_PROVINCES.map((name) => name.replace(" Province", ""));

  return [
    {
      name: "Level", lead: "Let us find your scholarship.", title: "What is the scholarship for?",
      picture: LEVEL_PICTURES[a.level] ?? "ok", summary: a.level,
      questions: [{ id: "level", kind: "options", label: "Level", options: [o("+2", "+2"), o("Bachelor", "Bachelor"), o("Master", "Master or above")] }],
    },
    ...(plusTwo ? [] : [{
      name: "Country", lead: "The place.", title: "Where do you want to study?", picture: "earth-ecology", summary: a.study && placeName(a),
      questions: [
        { id: "study", kind: "options", label: "Study in", options: STUDY } satisfies Question,
        ...when(abroad, { id: "countries", kind: "options", label: "Countries (optional)", optional: true, columns: 2, short: true, options: COUNTRIES[level] }),
      ],
    }]),
    {
      name: "Studies now", lead: "Your studies.", title: `Have you joined ${plusTwo ? "+2" : `a ${level}`} yet?`, picture: "book-reading",
      summary: a.stage === "new" ? "Not joined yet" : labelOf(STAGES[level], a.stage),
      questions: [
        { id: "stage", kind: "options", label: "Right now", options: STAGES[level] },
        { id: "school", kind: "options", label: "Which school did you go to?", columns: 2, options: SCHOOLS },
        ...when(master, { id: "work", kind: "options", label: "Full-time work after your Bachelor", columns: 2, short: true, options: WORK }),
      ],
    },
    {
      name: "Course", lead: "Your course.", title: a.stage === "new" || !a.stage ? "What do you want to study?" : "What are you studying?",
      picture: FIELD_PICTURES[a.field] ?? "thinking",
      summary: [labelOf(FIELDS[level], a.field), a.gpa && `GPA ${Number(a.gpa).toFixed(2)}`].filter(Boolean).join(", "),
      questions: [
        { id: "field", kind: "options", label: "Course", columns: 2, short: true, options: FIELDS[level] },
        { id: "gpa", kind: "gpa", label: plusTwo ? "Your SEE GPA" : master ? "Your Bachelor GPA" : "Your +2 GPA" },
      ],
    },
    {
      name: "Home", lead: "Your home.", title: "Where are you from?", picture: "puzzle-construct",
      summary: a.province && `${a.province} Province${a.age && `, ${a.age === "u21" ? "" : "age "}${lower(labelOf(AGES, a.age))}`}`,
      questions: [
        { id: "province", kind: "options", label: "Home province", columns: 2, short: true, options: same(...provinces) },
        ...when(abroad, { id: "age", kind: "options", label: "Your age", columns: 2, short: true, options: AGES }),
      ],
    },
    {
      name: "Family", lead: "Your family.", title: "Tell us a little about you", picture: "mother-children",
      summary: a.income && `${labelOf(INCOMES, a.income)} a year${a.groups.length ? `, ${count(a.groups.length, "group")}` : ""}`,
      questions: [
        { id: "income", kind: "options", label: "Family income in a year", columns: 2, short: true, options: INCOMES },
        { id: "groups", kind: "options", label: "Do any of these describe you? (optional)", optional: true, columns: 2, options: GROUPS },
      ],
    },
    ...(abroad ? [{
      name: "Going abroad", lead: "Going abroad.", title: "What do you have now?", picture: "working-laptop",
      summary: a.passport && [
        a.passport === "yes" ? "Passport" : "No passport yet",
        ({ have: "English score", can: "can take IELTS", no: "no English test" } as Record<string, string>)[a.english],
      ].filter(Boolean).join(", "),
      questions: [
        { id: "passport", kind: "options", label: "Passport", columns: 2, short: true, options: PASSPORT } satisfies Question,
        { id: "english", kind: "options", label: "IELTS or TOEFL", options: ENGLISH } satisfies Question,
        ...when(master, { id: "gap", kind: "options", label: "When did you finish your Bachelor?", columns: 2, options: GAPS }),
      ],
    }] : []),
    {
      name: "Ready for", lead: "Last question.", title: "What are you ready to do?", picture: "taking-note",
      summary: [
        a.will.length && `${a.will.length} of ${count(WILL.length, "step")}`,
        a.done.length && count(a.done.length, "achievement"),
      ].filter(Boolean).join(", "),
      questions: [
        { id: "will", kind: "options", label: abroad ? "I can (optional)" : "Select all that apply", optional: true, options: WILL },
        ...when(abroad, { id: "done", kind: "options", label: "I have been (optional)", optional: true, columns: 2, options: DONE }),
      ],
    },
  ];
}

export const toRequest = (a: Answers): ScholarshipRecommendRequest => ({ ...a, gpa: Number(a.gpa) });

export const STORAGE_KEY = "scholarship-recommender";
