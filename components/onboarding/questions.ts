import { NEPAL_DISTRICTS } from "@/lib/location-data";
import { PREFERENCE_LABELS, STUDENT_STATUS_LABELS } from "@/lib/student-status";

export type Option = { label: string; note?: string };

export type Question = {
  /** Also the key the answer is saved under in the student's preferences. */
  key: string;
  label: string;
  options: Option[];
  many?: boolean;
  max?: number;
  /** Render as a dropdown showing this placeholder instead of a list of rows. */
  placeholder?: string;
  /** Short options, so more fit side by side. */
  narrow?: boolean;
};

type Card = { lead?: string; title: string; sub: string; questions: Question[] };

export type Path = { note: string; about: Card; plans: Card; topics: string[] };

const toOptions = (list: (string | [string, string])[]): Option[] =>
  list.map((item) =>
    typeof item === "string" ? { label: item } : { label: item[0], note: item[1] },
  );

const DISTRICTS: Option[] = Object.entries(NEPAL_DISTRICTS)
  .flatMap(([province, districts]) =>
    districts.map((label) => ({ label, note: province.replace(" Province", "") })),
  )
  .sort((a, b) => a.label.localeCompare(b.label));

const COURSES = toOptions([
  ["BBS", "Management"],
  ["BBA", "Management"],
  ["BBM", "Management"],
  ["BHM", "Hospitality"],
  ["BSc CSIT", "Computing"],
  ["BCA", "Computing"],
  ["BIT", "Computing"],
  ["BE Civil", "Engineering"],
  ["BE Computer", "Engineering"],
  ["BE Electrical", "Engineering"],
  ["BArch", "Architecture, 5 years"],
  ["MBBS", "Medical"],
  ["BDS", "Medical"],
  ["BSc Nursing", "Medical"],
  ["BPharm", "Medical"],
  ["BPH", "Public health"],
  ["BSc", "Science"],
  ["BTech Food", "Food technology"],
  ["BSc Agriculture", "Agriculture"],
  ["BSc Forestry", "Forestry"],
  ["BA", "Humanities"],
  ["BSW", "Humanities"],
  ["BFA", "Fine arts"],
  ["BEd", "Education"],
  ["BICTE", "Education and ICT"],
  ["BA LLB", "Law, 5 years"],
]);

const district = (label: string): Question => ({
  key: "district",
  label,
  options: DISTRICTS,
  placeholder: "Select a district",
});

const university: Question = {
  key: "university",
  label: "Your university",
  placeholder: "Select a university",
  options: toOptions([
    "Tribhuvan University",
    "Kathmandu University",
    "Pokhara University",
    "Purbanchal University",
    "Agriculture and Forestry University",
    "Far Western University",
    "Mid-West University",
    "Lumbini Buddhist University",
    "Nepal Sanskrit University",
    "Nepal Open University",
    "Rajarshi Janak University",
    "Madan Bhandari University of Science and Technology",
    "Gandaki University",
    "Manmohan Technical University",
    ["Health sciences academy", "BPKIHS, NAMS, PAHS and others"],
    ["Foreign university", "studying at a college in Nepal"],
    "Other university",
  ]),
};

const studyPlace: Question = {
  key: "study_place",
  label: "Where do you want to study?",
  options: toOptions(["In Nepal", "Abroad", "Open to both"]),
  narrow: true,
};

export const PATHS: Record<string, Path> = {
  see: {
    note: "In Class 10 or waiting for the result",
    about: {
      title: "Tell us about your school",
      sub: "So SEE routines and results reach you on time.",
      questions: [
        {
          key: "study_stage",
          label: "Where are you with SEE?",
          options: toOptions(["Appearing this year", "Waiting for the result", "Grade increment exam", "I have my result"]),
        },
      ],
    },
    plans: {
      title: "What comes after SEE?",
      sub: "We will match +2 colleges and diploma programs to this.",
      questions: [
        {
          key: "wants_to_join",
          label: "What do you want to join?",
          options: toOptions([
            ["+2", "NEB, Class 11 and 12"],
            ["CTEVT diploma", "three-year technical course"],
            ["CTEVT pre-diploma", "about 18 months"],
            ["A Levels", "Cambridge"],
            ["Not sure yet", "show me all options"],
          ]),
        },
        district("Where do you want to study?"),
      ],
    },
    topics: ["SEE routine", "SEE result", "Grade increment exam", "+2 admissions", "CTEVT admissions", "Scholarships"],
  },
  plus_two: {
    note: "Class 11, Class 12 or finished",
    about: {
      title: "Tell us about your +2",
      sub: "So +2 routines, results and admissions reach you.",
      questions: [
        {
          key: "study_stage",
          label: "Where are you with +2?",
          options: toOptions(["In Class 11", "In Class 12", "Waiting for the result", "Grade increment exam", "I have my result"]),
        },
        {
          key: "stream",
          label: "Your stream",
          options: toOptions(["Science", "Management", "Humanities", "Education", "Law"]),
          narrow: true,
        },
      ],
    },
    plans: {
      title: "What do you want to study next?",
      sub: "Choose courses and we will track their entrance exams.",
      questions: [
        studyPlace,
        {
          key: "interested_courses",
          label: "Courses you like",
          options: COURSES,
          many: true,
          max: 5,
          placeholder: "Select a course",
        },
      ],
    },
    topics: ["NEB routine", "NEB result", "Entrance dates", "Bachelor’s admissions", "Scholarships", "Study abroad and NOC"],
  },
  diploma: {
    note: "CTEVT and other vocational courses",
    about: {
      title: "Tell us about your technical course",
      sub: "So CTEVT routines, results and training news reach you.",
      questions: [
        {
          key: "technical_field",
          label: "Your field",
          options: toOptions(["Engineering", "Health", "Agriculture and forestry", "Computer and IT", "Hotel and tourism", "Other trade"]),
        },
        {
          key: "technical_level",
          label: "Your level",
          options: toOptions([
            ["Diploma or PCL", "3 years"],
            ["Pre-diploma (TSLC)", "15 months to 2 years"],
          ]),
        },
      ],
    },
    plans: {
      title: "What do you want after your course?",
      sub: "Pick your main plan first.",
      questions: [
        {
          key: "main_plan",
          label: "Your main plan",
          options: toOptions(["Find a job in my field", "Get my licence", "Prepare for Lok Sewa", "Study further", "Work abroad", "Start my own work"]),
        },
        district("Where do you want to work or study?"),
      ],
    },
    topics: ["CTEVT routine", "CTEVT result", "CTEVT scholarships", "Licence exams", "Lok Sewa notices", "Job openings"],
  },
  bachelor: {
    note: "Currently enrolled in a bachelor’s",
    about: {
      title: "Tell us about your degree",
      sub: "So you only get notices from your own university.",
      questions: [
        {
          key: "current_course",
          label: "Your course",
          options: [...COURSES, { label: "Other course" }],
          placeholder: "Select a course",
        },
        university,
      ],
    },
    plans: {
      title: "What are you working toward?",
      sub: "We will balance studies and career for you.",
      questions: [
        {
          key: "goals",
          label: "Your goals",
          options: toOptions(["Get an internship", "Find a job", "Join a master’s", "Study abroad", "Prepare for Lok Sewa", "Start a business"]),
          many: true,
          max: 3,
        },
        district("Where is your college?"),
      ],
    },
    topics: ["Exam forms", "Exam routines", "Results", "Internships and jobs", "Scholarships", "Campus events"],
  },
  master: {
    note: "Currently enrolled in a master’s",
    about: {
      title: "Tell us about your master’s",
      sub: "So the right faculty notices reach you.",
      questions: [
        {
          key: "current_course",
          label: "Your program",
          options: toOptions(["MBA", "MBS", "MPA", "MSc", "MSc CSIT", "MCA", "ME or MSc Engineering", "MA", "MEd", "LLM", "MPH", "MD or MS", "Other"]),
          placeholder: "Select a program",
        },
        university,
      ],
    },
    plans: {
      title: "What do you want to do next?",
      sub: "We will look for funding and calls that fit.",
      questions: [
        {
          key: "goals",
          label: "Your goals",
          options: toOptions(["Find a thesis grant", "Publish a paper", "Apply for a PhD", "Get a teaching job", "Move up at work", "Study abroad"]),
          many: true,
          max: 3,
        },
        {
          key: "interested_countries",
          label: "Countries",
          options: toOptions(["Nepal", "Japan", "United Kingdom", "Australia", "South Korea", "United States", "Canada", "India", "China", "Germany", "Other country"]),
          many: true,
          narrow: true,
        },
      ],
    },
    topics: ["Semester exams", "Results", "Thesis notices", "Research grants", "PhD openings", "Scholarships"],
  },
  gap: {
    note: "Not enrolled right now",
    about: {
      title: "Where did you leave off?",
      sub: "This helps us suggest a realistic next step.",
      questions: [
        {
          key: "current_activity",
          label: "What are you doing now?",
          options: toOptions(["Working", "Looking for work", "Preparing for Lok Sewa", "Preparing to go abroad", "Taking a break"]),
        },
        {
          key: "last_level",
          label: "Last level you completed",
          options: toOptions(["SEE, non-graded (NG)", "SEE", "+2, non-graded (NG)", "+2", "Diploma", "Bachelor’s", "Master’s"]),
        },
      ],
    },
    plans: {
      title: "How would you like to study?",
      sub: "We will show programs that fit around your life.",
      questions: [
        {
          key: "wants_to_join",
          label: "What do you want to join?",
          options: toOptions(["Diploma", "Bachelor’s", "Master’s", "Short course or training", "Not sure yet"]),
        },
        district("Where do you want to study?"),
      ],
    },
    topics: ["Open admissions", "Online programs", "Short courses", "Job openings", "Scholarships"],
  },
  parent: {
    note: "Looking on behalf of a student",
    about: {
      title: "Tell us about your child",
      sub: "We only need their level, not their name.",
      questions: [
        {
          key: "child_level",
          label: "Level they study now",
          options: toOptions(["Below Class 8", "Class 8 or 9", "Class 10 (SEE)", "Class 11 or 12", "Finished +2", "Bachelor’s"]),
        },
        district("Where do you live?"),
      ],
    },
    plans: {
      title: "What matters most to you?",
      sub: "We will sort schools and colleges by this.",
      questions: [
        {
          key: "priorities",
          label: "Your priorities",
          options: toOptions(["Teaching quality", "Affordable fees", "Close to home", "Good reputation", "The right course", "Safe hostel"]),
          many: true,
          max: 3,
        },
      ],
    },
    topics: ["Admissions open", "Exam routines", "Results", "Scholarships", "Fee updates"],
  },
};

/** Card 1 was skipped, so we don't know who they are. */
const ANYONE: Path = {
  note: "",
  about: {
    lead: "No problem.",
    title: "Tell us about your studies",
    sub: "So the right notices reach you.",
    questions: [
      {
        key: "last_level",
        label: "Last level you completed",
        options: toOptions(["SEE", "+2", "Diploma", "Bachelor’s", "Master’s"]),
        narrow: true,
      },
      district("Where do you live?"),
    ],
  },
  plans: {
    lead: "Looking ahead.",
    title: "What do you want to study next?",
    sub: "We will show programs that fit.",
    questions: [
      {
        key: "wants_to_join",
        label: "What do you want to join?",
        options: toOptions(["+2", "Diploma", "Bachelor’s", "Master’s", "Short course or training", "Not sure yet"]),
      },
      studyPlace,
    ],
  },
  topics: ["Open admissions", "Entrance dates", "Exam routines", "Results", "Scholarships", "Job openings"],
};

const HEARD_FROM: Question = {
  key: "heard_from",
  label: "",
  options: toOptions(["Facebook", "Instagram", "TikTok", "YouTube", "Google search", "ChatGPT, Claude or other AI", "Friend or family", "School or college", "Event or education fair", "Other"]),
};

export const CARD_COUNT = 5;

/** The five cards for a status; an empty status gets the general questions. */
export function cardsFor(status: string): Card[] {
  const path = PATHS[status] ?? ANYONE;
  const lead = `${STUDENT_STATUS_LABELS[status]}.`;
  return [
    {
      lead: "Hi!",
      title: "Who are you?",
      sub: "We’ll show what fits you.",
      questions: [
        {
          key: "current_status",
          label: "",
          options: Object.entries(PATHS).map(([key, { note }]) => ({ label: STUDENT_STATUS_LABELS[key], note })),
        },
      ],
    },
    { lead, ...path.about },
    { lead, ...path.plans },
    {
      lead: "Almost there.",
      title: "What should we send you?",
      sub: "Only what you choose.",
      questions: [{ key: "notification_topics", label: "Topics", options: toOptions(path.topics), many: true }],
    },
    {
      lead: "Last one.",
      title: "How did you hear about us?",
      sub: "This helps us reach more students.",
      questions: [HEARD_FROM],
    },
  ];
}

export type Answers = Record<string, string | string[]>;

/** The answers to the questions this status is actually asked. */
export function answersFor(status: string, answers: Answers): Answers {
  const asked = cardsFor(status).slice(1).flatMap((card) => card.questions);
  return Object.fromEntries(
    asked.flatMap(({ key }) => (answers[key]?.length ? [[key, answers[key]]] : [])),
  );
}

const ALL_KEYS = new Set(
  ["", ...Object.keys(PATHS)].flatMap((status) =>
    cardsFor(status).flatMap((card) => card.questions.map((question) => question.key)),
  ),
);

/**
 * What to save. The endpoint keeps every key it is not sent, so questions this
 * status is not asked are sent as null to clear answers from an earlier run.
 */
export function onboardingPreferences(status: string, answers: Answers): Record<string, unknown> {
  return {
    ...Object.fromEntries([...ALL_KEYS].map((key) => [key, null])),
    ...(status && { current_status: status }),
    ...answersFor(status, answers),
  };
}

/** Saved answers as [question, answer] pairs, worded the way the student was asked. */
export function describePreferences(saved: Record<string, unknown>): [string, string][] {
  const status = String(saved.current_status ?? "");
  // Statuses from the old popup had other questions, so they get the plain names.
  const asked = status && !(status in PATHS) ? [] : cardsFor(status).slice(1, 3).flatMap((card) => card.questions);
  const labels = { ...PREFERENCE_LABELS, ...Object.fromEntries(asked.map(({ key, label }) => [key, label])) };
  return Object.entries(labels).flatMap(([key, label]): [string, string][] => {
    const value = [saved[key] ?? []].flat().join(", ");
    if (!value) return [];
    return [[label, key === "current_status" ? (STUDENT_STATUS_LABELS[value] ?? value) : value]];
  });
}
