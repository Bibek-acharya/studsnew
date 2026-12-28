import { NEPAL_DISTRICTS, NEPAL_PROVINCES } from "@/lib/location-data";
import type { CollegeRecommenderRequest } from "@/services/api";

export interface Answers {
  level: "" | "+2" | "Bachelor" | "Master";
  before: string;
  goal: string;
  work: string;
  field: string;
  like: string;
  gpa: string;
  /** Thousands of rupees a year. */
  budget: number;
  aid: string;
  province: string;
  district: string;
  stay: string;
  trip: string;
  shift: string;
  type: string;
  university: string;
  care: string[];
  must: string[];
}

export const START: Answers = {
  level: "", before: "", goal: "", work: "", field: "", like: "", gpa: "", budget: 150, aid: "", province: "",
  district: "", stay: "", trip: "", shift: "", type: "", university: "", care: [], must: [],
};

/** Answers that stop making sense when an earlier one changes. */
const RESET: Partial<Record<keyof Answers, (keyof Answers)[]>> = {
  level: ["before", "goal", "work", "field", "like", "gpa", "shift", "university"],
  field: ["like"],
  province: ["district", "trip"],
  district: ["trip"],
  stay: ["trip"],
};

export function answer<K extends keyof Answers>(answers: Answers, id: K, value: Answers[K]): Answers {
  if (answers[id] === value) return answers;
  const next = { ...answers, [id]: value };
  for (const key of RESET[id] ?? []) Object.assign(next, { [key]: START[key] });
  return next;
}

export interface Option {
  value: string;
  label: string;
  note?: string;
}

export interface Question<A = Answers> {
  id: keyof A & string;
  kind: "options" | "gpa" | "budget" | "select";
  label: string;
  options?: Option[];
  /** Columns from `sm` up. */
  columns?: 2 | 3;
  /** Short labels, so a phone keeps two columns. */
  short?: boolean;
  max?: number;
  optional?: boolean;
}

export interface Step<A = Answers> {
  name: string;
  lead: string;
  title: string;
  picture: string;
  summary: string;
  questions: Question<A>[];
}

export const MAX_BUDGET = 300;
export const MAX_CARE = 3;

const o = (value: string, label: string, note?: string): Option => ({ value, label, note });
const NOT_SURE = o("any", "Not sure yet");

const BEFORE = {
  "+2": {
    lead: "Your SEE.", title: "Did you get C+ in Maths and Science?",
    options: [o("yes", "Yes, in both"), o("no", "No, below C+ in one"), o("wait", "My result is not out yet")],
  },
  Bachelor: {
    lead: "Your +2.", title: "What did you study before?",
    options: [
      o("pcm", "Science with Maths"), o("bio", "Science with Biology"), o("mgm", "Management with Maths"),
      o("mg", "Management without Maths"), o("other", "Humanities, Law or Education"), o("alt", "A Level, CTEVT or other"),
    ],
  },
  Master: {
    lead: "Your Bachelor.", title: "What did you study before?",
    options: [
      o("mgmt", "Management"), o("it", "IT or Computing"), o("micro", "Microbiology"), o("phys", "Physics"),
      o("hum", "Humanities or Social work"), o("alt", "Another degree"),
    ],
  },
};

const GOALS = {
  "+2": [
    o("eng", "Engineering or IT"), o("med", "Medicine or health"), o("biz", "Business or banking"),
    o("law", "Law or government job"), o("abroad", "Study abroad"), NOT_SURE,
  ],
  Bachelor: [
    o("job", "Get a good job"), o("study", "Study a Master"), o("abroad", "Go abroad"), o("biz", "Start a business"),
    o("gov", "Lok Sewa or government job"), NOT_SURE,
  ],
  Master: [
    o("job", "Grow in my job"), o("study", "Teach or do research"), o("abroad", "Go abroad"), o("biz", "Start a business"),
    o("gov", "Lok Sewa or government job"), NOT_SURE,
  ],
};

const FIELDS = {
  "+2": [
    o("sci", "Science", "Physics, Chemistry, Biology or Maths"), o("mgmt", "Management", "Business, Computer, Hotel"),
    o("hum", "Humanities", "Social studies, languages"), o("law", "Law", "Legal studies"),
  ],
  Bachelor: [
    o("it", "IT and Computing", "BIT, BITM, BSc CSIT, BCA"), o("mgmt", "Management", "BBA, BBS"),
    o("eng", "Engineering", "Civil, Computer, Architecture"), o("sci", "Science", "Microbiology, Physics"),
    o("law", "Law", "BA LLB"), o("hum", "Humanities", "BA, BSW"),
  ],
  Master: [
    o("mgmt", "Management", "MBA, MBS"), o("it", "IT", "MIT"), o("sci", "Science", "Microbiology, Physics"),
    o("hum", "Humanities", "MA Sociology"),
  ],
};

/** The +2 field a goal calls for. */
const GOAL_FIELD: Record<string, [string, string]> = {
  eng: ["sci", "Needed for engineering"],
  med: ["sci", "Needed for medicine"],
  biz: ["mgmt", "Good for business"],
  law: ["law", "Good for law"],
};

const LIKES = [
  o("tech", "Computers and phones"), o("build", "Building and designing"), o("money", "Business and money"),
  o("sci", "Science and nature"), o("law", "Law and debate"), o("people", "Helping people"),
];
const LIKED_FIELD: Record<string, string> = { tech: "it", build: "eng", money: "mgmt", sci: "sci", law: "law", people: "hum" };

const AID = [o("yes", "Yes, I need one"), o("nice", "It would help"), o("no", "No")];
const STAYS = [o("home", "At home"), o("hostel", "In a college hostel"), o("room", "In a rented room")];
const TRIPS = [o("30", "Up to 30 minutes"), o("60", "Up to 1 hour"), o("any", "More is fine")];
const TYPES = [o("private", "Private"), o("public", "Community or government"), o("any", "Any")];
const CARE = [
  o("teach", "Good teaching"), o("results", "Strong exam results"), o("career", "Internships and jobs"), o("cost", "Low fees"),
  o("name", "Well-known college"), o("labs", "Good labs and library"), o("support", "Extra classes and support"),
  o("campus", "Clubs, sports and events"),
];
const MUST = [
  o("library", "Library"), o("computer", "Computer lab"), o("science", "Science lab"), o("wifi", "Wi-Fi"), o("cafe", "Canteen"),
  o("sports", "Sports"), o("bus", "College bus"), o("hall", "Seminar hall"), o("clubs", "Clubs"),
];

/** The value is the part of the name every spelling shares: "Mid-West" finds "Mid-Western University". */
const UNIVERSITIES = [
  o("Tribhuvan", "Tribhuvan University"), o("Kathmandu University", "Kathmandu University"),
  o("Purbanchal", "Purbanchal University"), o("Pokhara University", "Pokhara University"),
  o("Agriculture", "Agriculture and Forestry University"), o("Bagmati University", "Bagmati University"),
  o("Far Western", "Far Western University (Sudurpaschim)"), o("Gandaki University", "Gandaki University"),
  o("Lumbini Buddhist", "Lumbini Buddhist University"), o("Lumbini Technological", "Lumbini Technological University"),
  o("Madan Bhandari", "Madan Bhandari University of Science and Technology"),
  o("Madhesh Agricultural", "Madhesh Agricultural University"), o("Madhesh University", "Madhesh University"),
  o("Manmohan", "Manmohan Technical University"),
  o("Dasharath Chand", "Martyr Dasharath Chand University of Health Science"),
  o("Mid-West", "Mid-West University (Madhyapaschim)"), o("Nepal Open", "Nepal Open University"),
  o("Nepal Sanskrit", "Nepal Sanskrit University"), o("Rajarshi Janak", "Rajarshi Janak University"),
  o("University of Nepal", "University of Nepal"), o("Yogamaya", "Yogamaya Ayurveda University"),
];

const FIELD_PICTURES: Record<string, string> = {
  it: "relax-work", eng: "puzzle-construct", mgmt: "business-presentation", sci: "ecology-tree", law: "newspaper-reading", hum: "book-reading",
};

const when = (shown: boolean, question: Question): Question[] => (shown ? [question] : []);
const labelOf = (options: Option[], value: string) => options.find((option) => option.value === value)?.label ?? "";
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export const rupees = (thousands: number) => `Rs ${(thousands * 1000).toLocaleString("en-IN")}`;
export const budgetText = (budget: number) => (budget >= MAX_BUDGET ? "Rs 3 lakh or more" : rupees(budget));

/** The entry rule a past study or GPA breaks for a field, as a short note and as a reason. Mirrors programEntry in recommender.go. */
export function closedField({ level, before, gpa }: Answers, field: string): { note: string; why: string } | null {
  const only = (...allowed: string[]) => !!before && !allowed.includes(before);
  const grade = isGpa(gpa) ? Number(gpa) : 4;
  switch (level + field) {
    case "+2sci":
      return before === "no"
        ? { note: "Needs C+ in Maths and Science", why: "+2 Science needs C+ in Maths and Science." }
        : null;
    case "Bacheloreng":
      return only("pcm", "alt")
        ? { note: "Needs +2 Science with Maths", why: "Engineering needs +2 Science with Physics, Chemistry and Maths." }
        : null;
    case "Bachelorsci":
      return only("pcm", "bio", "alt") ? { note: "Needs +2 Science", why: "BSc courses need +2 Science." } : null;
    case "Masterit":
      if (only("it", "alt")) return { note: "Needs an IT Bachelor", why: "MIT needs an IT-related Bachelor degree." };
      return grade < 2 ? { note: "Needs GPA 2.0 or above", why: "MIT needs a Bachelor GPA of 2.0 or above." } : null;
    case "Mastersci":
      return only("micro", "phys", "alt")
        ? { note: "Needs a Science Bachelor", why: "MSc courses need a Bachelor in the same subject." }
        : null;
    default:
      return null;
  }
}

/** Why a student cannot join anything they asked for, or "" when no rule is in the way. */
export function whyClosed(answers: Answers): string {
  if (answers.level === "+2" && isGpa(answers.gpa) && Number(answers.gpa) < 1.6) {
    return "Class 11 needs an SEE GPA of 1.6 or above.";
  }
  return closedField(answers, answers.field)?.why ?? "";
}

export const fieldName = ({ level, field }: Answers) => (level && field !== "any" ? labelOf(FIELDS[level], field) : "");
export const placeName = ({ province, district }: Answers) =>
  province === "any" ? "Nepal" : district || `${province} Province`;

export function stepsFor(a: Answers): Step[] {
  const level = a.level || "Bachelor";
  const plusTwo = level === "+2";
  const before = BEFORE[level];
  const goalField = plusTwo ? GOAL_FIELD[a.goal] : undefined;
  const districts = NEPAL_DISTRICTS[`${a.province} Province`] ?? [];
  const provinces = NEPAL_PROVINCES.map((name) => name.replace(" Province", ""));

  const interest: Step = {
    name: "Interest", lead: "No problem.", title: "What do you enjoy most?",
    picture: FIELD_PICTURES[LIKED_FIELD[a.like]] ?? "idea-bulb", summary: labelOf(LIKES, a.like),
    questions: [{ id: "like", kind: "options", label: "Pick one, we will suggest a course", options: LIKES }],
  };

  return [
    {
      name: "Level", lead: "Let us find your college.", title: "What are you joining next?", picture: "ok", summary: a.level,
      questions: [{ id: "level", kind: "options", label: "Level", options: [o("+2", "+2"), o("Bachelor", "Bachelor"), o("Master", "Master")] }],
    },
    {
      name: plusTwo ? "SEE grades" : "Studied before", lead: before.lead, title: before.title,
      picture: plusTwo ? "taking-note" : "book-reading", summary: labelOf(before.options, a.before),
      questions: [{ id: "before", kind: "options", label: "Your grades", options: before.options }],
    },
    {
      name: "Goal", lead: "Your goal.", title: `What do you want ${plusTwo ? "to do after +2" : "after your degree"}?`,
      picture: "productive-goal-target",
      summary: labelOf(GOALS[level], a.goal) + (a.work === "yes" ? ", will work too" : ""),
      questions: [
        { id: "goal", kind: "options", label: "After this level", options: GOALS[level] },
        ...when(!plusTwo, {
          id: "work", kind: "options", label: "Will you work while you study?", columns: 2, short: true,
          options: [o("yes", "Yes"), o("no", "No")],
        }),
      ],
    },
    {
      name: "Course", lead: "Your course.", title: "What do you want to study?", picture: FIELD_PICTURES[a.field] ?? "thinking",
      summary: a.field && [fieldName(a) || "Any field", a.gpa && `GPA ${Number(a.gpa).toFixed(2)}`].filter(Boolean).join(", "),
      questions: [
        {
          id: "field", kind: "options", label: `${level} fields`,
          options: [
            ...FIELDS[level].map((field) => ({
              ...field,
              note: closedField(a, field.value)?.note ?? (goalField?.[0] === field.value ? goalField[1] : field.note),
            })),
            NOT_SURE,
          ],
        },
        {
          id: "gpa", kind: "gpa",
          label: plusTwo ? (a.before === "wait" ? "GPA you expect" : "Your SEE GPA") : level === "Master" ? "Your Bachelor GPA" : "Your +2 GPA",
        },
      ],
    },
    ...(a.field === "any" ? [interest] : []),
    {
      name: "Fees", lead: "About money.", title: "What can your family pay in a year?", picture: "marketing-saving-piggy",
      summary: a.budget >= MAX_BUDGET ? `${budgetText(a.budget)} a year` : `Up to ${budgetText(a.budget)} a year`,
      questions: [
        { id: "budget", kind: "budget", label: "College fees in one year, without hostel" },
        { id: "aid", kind: "options", label: "Do you need a scholarship?", options: AID },
      ],
    },
    {
      name: "Place", lead: "The place.", title: "Where do you want to study?", picture: "earth-ecology",
      summary: a.province && (a.province === "any" ? "Anywhere in Nepal" : placeName(a)),
      questions: [
        {
          id: "province", kind: "options", label: "Province", columns: 2, short: true,
          options: [...provinces.map((name) => o(name, name)), o("any", "Anywhere")],
        },
        {
          id: "district", kind: "select", label: "District (optional)", optional: true,
          options: [o("", "Any district"), ...districts.map((name) => o(name, name))],
        },
      ],
    },
    {
      name: "Stay", lead: "Your day.", title: "Where will you live?", picture: "puzzle-construct",
      summary: labelOf(STAYS, a.stay) + (a.trip ? `, travel ${lower(labelOf(TRIPS, a.trip))}` : ""),
      questions: [
        { id: "stay", kind: "options", label: "During college", options: STAYS },
        ...when(a.stay === "home" && !!a.district, { id: "trip", kind: "options", label: "Travel to college, one way", options: TRIPS }),
      ],
    },
    {
      name: "College type", lead: "The college.", title: "What kind of college suits you?", picture: "choose-select",
      summary: a.shift && [
        a.shift === "any" ? "Any class time" : `${a.shift} classes`,
        a.type && a.type !== "any" && lower(labelOf(TYPES, a.type)),
        labelOf(UNIVERSITIES, a.university),
      ].filter(Boolean).join(", "),
      questions: [
        {
          id: "shift", kind: "options", label: "Class time", columns: level === "Master" ? 2 : 3, short: true,
          options: [
            o("Morning", "Morning"), o("Day", "Day"), ...(level === "Master" ? [o("Evening", "Evening")] : []), o("any", "Any time"),
          ],
        },
        { id: "type", kind: "options", label: "College", options: TYPES },
        ...when(!plusTwo, {
          id: "university", kind: "select", label: "University",
          options: [o("", "Choose a university"), o("any", "Any university"), ...UNIVERSITIES],
        }),
      ],
    },
    {
      name: "Priorities", lead: "What you care about.", title: "What matters most to you?", picture: "heart-spread",
      summary: a.care.map((value) => labelOf(CARE, value)).join(", "),
      questions: [{ id: "care", kind: "options", label: `Choose up to ${MAX_CARE}`, max: MAX_CARE, columns: 2, options: CARE }],
    },
    {
      name: "Campus", lead: "Last question.", title: "What must the campus have?", picture: "working-laptop",
      summary: a.must.map((value) => labelOf(MUST, value)).join(", "),
      questions: [{ id: "must", kind: "options", label: "Select all that apply", optional: true, columns: 2, short: true, options: MUST }],
    },
  ];
}

export const isGpa = (gpa: string) => Number(gpa) > 0 && Number(gpa) <= 4;
const isBlank = <A>(a: A, { id }: Question<A>) => String(a[id]) === "";

export const isComplete = <A extends { gpa: string }>(step: Step<A>, a: A) =>
  step.questions.every((q) => q.optional || (q.kind === "gpa" ? isGpa(a.gpa) : !isBlank(a, q)));
export const canSkip = <A>(step: Step<A>, a: A) => step.questions.every((q) => q.optional && isBlank(a, q));

export const toRequest = (a: Answers): CollegeRecommenderRequest => ({
  ...a, level: a.level || "Bachelor", gpa: Number(a.gpa), budget: a.budget * 1000,
});

// ---- Saved progress ----

export interface Progress<A = Answers> {
  answers: A;
  step: number;
  /** The student has seen results for these answers. */
  done: boolean;
  shortlist: number[];
}

export const STORAGE_KEY = "college-recommender";

/** Reads saved progress. Anything unreadable or out of date starts over. */
export function readProgress<A extends { gpa: string; level: string }>(
  raw: string | null, start: A, stepsFor: (answers: A) => Step<A>[],
): Progress<A> | null {
  try {
    const saved = JSON.parse(raw ?? "") as Progress<A>;
    const answers = { ...start, ...saved.answers };
    const known = (Object.keys(start) as (keyof A)[]).every(
      (key) => typeof answers[key] === typeof start[key] && Array.isArray(answers[key]) === Array.isArray(start[key]),
    );
    if (!known || !["", "+2", "Bachelor", "Master"].includes(answers.level)) return null;
    const steps = stepsFor(answers);
    const incomplete = steps.findIndex((step) => !isComplete(step, answers));
    const last = incomplete < 0 ? steps.length - 1 : incomplete;
    return {
      answers,
      step: Math.min(Math.max(0, Number(saved.step) || 0), last),
      done: !!saved.done && incomplete < 0,
      shortlist: Array.isArray(saved.shortlist) ? saved.shortlist.filter(Number.isInteger) : [],
    };
  } catch {
    return null;
  }
}

// ---- Profile ----

export interface EducationEntry {
  level?: string;
  stream?: string;
  grade?: string;
}

/** What a student's profile already answers. The highest finished level decides the next one. */
export function fromProfile(
  entries: EducationEntry[], fields: unknown, options: Record<"+2" | "Bachelor" | "Master", Option[]> = FIELDS,
): Partial<Pick<Answers, "level" | "gpa" | "field">> {
  const next = (level = ""): Answers["level"] => {
    if (/bachelor/i.test(level)) return "Master";
    if (/\+2|12|plus two|higher secondary|a[\s-]?level/i.test(level)) return "Bachelor";
    return /see|slc|10/i.test(level) ? "+2" : "";
  };
  const order = ["", "+2", "Bachelor", "Master"];
  const latest = [...entries].sort((a, b) => order.indexOf(next(b.level)) - order.indexOf(next(a.level)))[0];
  const level = next(latest?.level);
  if (!level) return {};
  const wanted = Array.isArray(fields) && typeof fields[0] === "string" ? fields[0] : "";
  const field = options[level].find(({ label }) => wanted && label.toLowerCase().startsWith(wanted.toLowerCase()));
  const gpa = latest?.grade?.trim() ?? "";
  return { level, ...(isGpa(gpa) ? { gpa } : {}), ...(field ? { field: field.value } : {}) };
}
