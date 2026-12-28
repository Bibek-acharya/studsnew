import {
  Armchair, BedDouble, BookOpen, Bus, Camera, CircleParking, Coffee, Cross, FlaskConical, Headphones,
  Laptop, type LucideIcon, Mic, Monitor, Presentation, Scale, Users, Volleyball, Wifi,
} from "lucide-react";
import {
  LEVELS, nameList, parseFee, type CompareCollege, type CompareReview, type Level, type Program,
} from "./compareData";

export type Cell =
  | { kind: "text"; text: string; sub?: string; look?: "muted" | "offered" | "missing" }
  | { kind: "bar"; text: string; percent: number; sub?: string; star?: boolean }
  | { kind: "list"; items: string[] }
  | { kind: "stars"; counts: number[]; total: number }
  | { kind: "photos"; urls: string[] }
  | { kind: "review"; review: CompareReview }
  | { kind: "write-review" };

export interface Row {
  label: string;
  note?: string;
  icon?: LucideIcon;
  cells: Cell[];
  /** Hidden by the tab's "differences" switch. */
  hideOnDiff: boolean;
}

export interface Section {
  head?: string;
  sub?: string;
  rows: Row[];
}

export const TABS = [
  { key: "overview", label: "Overview", head: "How they compare", diff: true },
  { key: "academics", label: "Academics", head: "Programs", diff: true },
  { key: "facilities", label: "Facilities", head: "Life on campus", diff: true },
  { key: "fees", label: "Fees & Scholarships", head: "What it costs", diff: true },
  { key: "admission", label: "Admission", head: "How to get in", diff: true },
  { key: "career", label: "Careers", head: "After graduation", diff: true },
  { key: "reviews", label: "Reviews", head: "What students say", diff: false },
  { key: "photos", label: "Photos", head: "See the campus", diff: false },
] as const;
export type TabKey = (typeof TABS)[number]["key"];

/** Short labels for the review form's categories (lib/review-types). */
const RATING_LABELS: Record<string, string> = {
  "Teaching Quality & Faculty Support": "Teaching",
  "Infrastructure & Lab Facilities": "Labs",
  "Library & Resources": "Library",
  "Social & Campus Life": "Campus life",
  "Student Clubs & Activities": "Clubs",
  "Hostels & Accommodation": "Hostel",
  "Value for Money": "Value for money",
  "Placement & Internships": "Placement",
};
const OVERVIEW_RATINGS = [
  "Teaching Quality & Faculty Support", "Infrastructure & Lab Facilities", "Library & Resources",
  "Social & Campus Life", "Value for Money", "Placement & Internships",
];
const CAMPUS_RATINGS = [
  "Library & Resources", "Infrastructure & Lab Facilities", "Hostels & Accommodation",
  "Social & Campus Life", "Student Clubs & Activities",
];
const CAREER_RATINGS = ["Placement & Internships", "Teaching Quality & Faculty Support", "Value for Money"];

/** Colleges type facility names freely, so rows match on words. "Library & e-library" fills two rows. */
const FACILITIES: [group: string, label: string, icon: LucideIcon, match: RegExp][] = [
  ["Learning", "Digital library", Laptop, /(digital|e-?)\s?library|e-?books/i],
  ["Learning", "Library", BookOpen, /(?<!digital |e-|\be)library/i],
  ["Learning", "Smart classrooms", Presentation, /class\s?room|projector/i],
  ["Learning", "Auditorium or seminar hall", Mic, /auditorium|seminar|conference/i],
  ["Labs", "Computer lab", Monitor, /computer|\bit lab/i],
  ["Labs", "Moot court", Scale, /moot/i],
  ["Labs", "Science laboratories", FlaskConical, /science|physics|chemistry|biology|(?<!computer |\bit )\b(labs?\b|laborator)/i],
  ["Campus life", "Wi-Fi", Wifi, /wi-?\s?fi|internet/i],
  ["Campus life", "Canteen", Coffee, /canteen|cafe|cafeteria|food/i],
  ["Campus life", "Sports", Volleyball, /\bsports?\b|futsal|basketball|playground|gym/i],
  ["Campus life", "Clubs and events", Users, /club|extra.?curricular|\beca\b/i],
  ["Stay and travel", "Hostel", BedDouble, /hostel|accommodation|dormitor/i],
  ["Stay and travel", "College bus", Bus, /\bbus\b|transport/i],
  ["Stay and travel", "Parking", CircleParking, /parking/i],
  ["Care and safety", "Counselling", Headphones, /counsel/i],
  ["Care and safety", "CCTV and security", Camera, /cctv|security/i],
  ["Care and safety", "Medical room", Cross, /medical|health|first aid|clinic/i],
];
const FACILITY_GROUPS = ["Learning", "Labs", "Campus life", "Stay and travel", "Care and safety", "Other"];

const muted = (text = "Not listed"): Cell => ({ kind: "text", text, look: "muted" });
const value = (text: string): Cell => (text ? { kind: "text", text } : muted());
const bar = (amount: number, max: number, text: string, more?: { sub?: string; star?: boolean }): Cell => ({
  kind: "bar", text, percent: Math.min(100, Math.round((amount / max) * 100)), ...more,
});
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const find = (college: CompareCollege, key: string) => college.programs.find((p) => p.key === key);

/** Every program once, shared ones first. */
export function unionPrograms(colleges: CompareCollege[]): (Program & { offeredBy: CompareCollege[] })[] {
  const all = new Map<string, Program>();
  colleges.forEach((c) => c.programs.forEach((p) => all.has(p.key) || all.set(p.key, p)));
  return [...all.values()]
    .map((p) => ({ ...p, offeredBy: colleges.filter((c) => find(c, p.key)) }))
    .sort((a, b) => b.offeredBy.length - a.offeredBy.length);
}

export const levelsOf = (colleges: CompareCollege[]): Level[] =>
  LEVELS.filter((level) => colleges.some((c) => c.programs.some((p) => p.level === level)));

function matchFacility(college: CompareCollege, label: string) {
  return college.facilities.find((f) => facilityLabels(f.name).includes(label));
}
const facilityLabels = (name: string) => {
  const labels = FACILITIES.filter(([, , , match]) => match.test(name)).map(([, label]) => label);
  return labels.length ? labels : [name];
};

function averageRating(college: CompareCollege, category: string): number {
  const scores = college.reviews.map((r) => Number(r.ratings[category])).filter((n) => n > 0);
  return scores.length ? scores.reduce((sum, n) => sum + n, 0) / scores.length : 0;
}

function bestFor(college: CompareCollege, others: CompareCollege[]): Cell {
  const programs = college.programs.filter((p) => !others.some((o) => find(o, p.key))).map((p) => p.name);
  const labels = [...new Set(college.facilities.flatMap((f) => facilityLabels(f.name)))];
  const facilities = labels.filter((label) => !others.some((o) => matchFacility(o, label)));
  const levels = LEVELS.filter((l) => l !== "Other" && college.programs.some((p) => p.level === l));
  const items = [
    programs.length && `Programs only here: ${nameList(programs, 3)}`,
    facilities.length && `Facilities only here: ${nameList(facilities, 3)}`,
    college.programs.length && [plural(college.programs.length, "program"), levels.join(", ")].filter(Boolean).join(": "),
    college.location && `A campus in ${college.location}`,
  ].filter((item): item is string => !!item);
  return items.length ? { kind: "list", items } : muted();
}

export function buildSections(
  tab: TabKey,
  colleges: CompareCollege[],
  pick: { level?: Level; program?: string; reviews?: number } = {},
): Section[] {
  const row = (label: string, cell: (c: CompareCollege, i: number) => Cell, more: Partial<Row> = {}): Row => {
    const cells = colleges.map(cell);
    const same = cells.every((c) => JSON.stringify(c) === JSON.stringify(cells[0]));
    return { label, cells, hideOnDiff: same, ...more };
  };
  const ratings = (categories: string[]): Section => {
    const rated = categories.filter((category) => colleges.some((c) => averageRating(c, category)));
    return {
      head: "Student ratings",
      sub: rated.length ? "out of 5" : undefined,
      rows: rated.length
        ? rated.map((category) =>
            row(RATING_LABELS[category], (c) => {
              const score = averageRating(c, category);
              return score ? bar(score, 5, score.toFixed(1), { star: true }) : muted("Not rated yet");
            }),
          )
        : [row("All areas", () => muted("No ratings yet"))],
    };
  };
  const union = unionPrograms(colleges);
  /** Bars share one scale, and only plain totals get one. */
  const feeCells = (keys: string[]) => {
    const amounts = keys.flatMap((key) => colleges.map((c) => parseFee(find(c, key)?.fee ?? "") ?? 0));
    const max = Math.max(1, ...amounts);
    return (key: string) => (c: CompareCollege): Cell => {
      const program = find(c, key);
      if (!program) return muted("Not offered");
      if (!program.fee) return muted("Contact college");
      const amount = parseFee(program.fee);
      return amount ? bar(amount, max, program.fee) : value(program.fee);
    };
  };
  const seatText = (p: Program) => (p.seats ? plural(p.seats, "seat") : "");

  if (tab === "overview") {
    const levels = levelsOf(colleges);
    const count = (c: CompareCollege, level: Level) => c.programs.filter((p) => p.level === level).length;
    const most = Math.max(1, ...colleges.flatMap((c) => levels.map((level) => count(c, level))));
    const top = union.slice(0, 6);
    const fee = feeCells(top.map((p) => p.key));
    return [
      { rows: [row("Best for", (c) => bestFor(c, colleges.filter((o) => o !== c)), { hideOnDiff: false })] },
      ratings(OVERVIEW_RATINGS),
      {
        head: "Programs offered",
        rows: levels.length
          ? levels.map((level) =>
              row(level, (c) => (count(c, level) ? bar(count(c, level), most, String(count(c, level))) : muted("None"))),
            )
          : [row("All levels", () => muted())],
      },
      ...(top.length
        ? [{ head: "Course fees", sub: "as listed by each college", rows: top.map((p) => row(p.name, fee(p.key))) }]
        : []),
      {
        head: "About the college",
        rows: [
          row("Established", (c) => value(c.established)),
          row("Type", (c) => value(c.type)),
          row("Location", (c) => value(c.location)),
          row("Affiliation", (c) => value(c.affiliation)),
          row("Students now", (c) => value(c.students)),
          row("StudSphere verified", (c): Cell =>
            c.verified
              ? { kind: "text", text: "Verified", look: "offered" }
              : { kind: "text", text: "Not verified yet", look: "missing" },
          ),
        ],
      },
    ];
  }

  if (tab === "academics") {
    const levels = levelsOf(colleges);
    const level = pick.level && levels.includes(pick.level) ? pick.level : levels[0];
    if (!level) return [{ head: "Programs", rows: [row("All levels", () => muted())] }];
    const programs = union.filter((p) => p.level === level);
    const mostSeats = Math.max(1, ...colleges.flatMap((c) => c.programs.map((p) => p.seats)));
    return [
      {
        head: level === "Other" ? "Other programs" : `${level} programs`,
        rows: programs.map((p) =>
          row(
            p.name,
            (c): Cell => {
              const own = find(c, p.key);
              if (!own) return muted("Not offered");
              return own.seats
                ? bar(own.seats, mostSeats, seatText(own), { sub: own.duration })
                : { kind: "text", text: "Offered", sub: own.duration, look: "offered" };
            },
            { hideOnDiff: p.offeredBy.length < colleges.length },
          ),
        ),
      },
      ratings(["Teaching Quality & Faculty Support", "Infrastructure & Lab Facilities", "Library & Resources"]),
    ];
  }

  if (tab === "facilities") {
    const labels = [...new Set(colleges.flatMap((c) => c.facilities.flatMap((f) => facilityLabels(f.name))))];
    const total = Math.max(1, labels.length);
    const known = (label: string) => FACILITIES.find(([, name]) => name === label);
    const lead = [
      row("Facilities", (c) => {
        const count = labels.filter((label) => matchFacility(c, label)).length;
        return count ? bar(count, total, `${count} of ${total}`) : muted();
      }),
    ];
    if (colleges.some((c) => c.photos.length)) {
      lead.push(
        row("Campus", (c) => (c.photos.length ? { kind: "photos", urls: c.photos.slice(0, 2) } : muted("No photos yet")), {
          hideOnDiff: false,
        }),
      );
    }
    return [
      { rows: lead },
      ratings(CAMPUS_RATINGS),
      ...FACILITY_GROUPS.map((group) => ({
        head: group,
        rows: labels
          .filter((label) => (known(label)?.[0] ?? "Other") === group)
          .map((label) =>
            row(
              label,
              (c): Cell => {
                const facility = matchFacility(c, label);
                return facility
                  ? { kind: "text", text: facility.detail || "Yes", look: "offered" }
                  : { kind: "text", text: "Not listed", look: "missing" };
              },
              {
                icon: known(label)?.[2] ?? Armchair,
                hideOnDiff: colleges.every((c) => matchFacility(c, label)),
              },
            ),
          ),
      })).filter((section) => section.rows.length),
    ];
  }

  const program = union.find((p) => p.key === pick.program) ?? union[0];
  const forProgram = (cell: (p: Program, c: CompareCollege) => Cell) => (c: CompareCollege) => {
    const own = program && find(c, program.key);
    return own ? cell(own, c) : muted("Not offered");
  };

  if (tab === "fees") {
    const similar = program ? union.filter((p) => p.key !== program.key && p.level === program.level).slice(0, 3) : [];
    const fee = feeCells(program ? [program, ...similar].map((p) => p.key) : []);
    const most = Math.max(0, ...colleges.map((c) => c.scholarships.length));
    return [
      program
        ? {
            head: program.name,
            rows: [
              row("Course fee", fee(program.key), { note: "As listed by the college" }),
              row("Duration", forProgram((p) => value(p.duration))),
              row("Seats for this program", forProgram((p) => (p.seats ? value(seatText(p)) : muted("Contact college")))),
            ],
          }
        : { head: "Fees", rows: [row("Course fee", () => muted("Contact college"))] },
      ...(similar.length
        ? [{ head: "Similar programs", sub: "course fee", rows: similar.map((p) => row(p.name, fee(p.key))) }]
        : []),
      {
        head: "Scholarships",
        rows: most
          ? Array.from({ length: most }, (_, i) =>
              row(`Scholarship ${i + 1}`, (c): Cell => {
                const s = c.scholarships[i];
                if (!s) return muted(i ? "No more listed" : "None listed");
                return { kind: "text", text: s.title, sub: [s.value, s.deadline && `Apply by ${s.deadline}`].filter(Boolean).join(", ") };
              }),
            )
          : [row("All scholarships", () => muted("None listed"))],
      },
    ];
  }

  if (tab === "admission") {
    if (!program) return [{ head: "Admission", rows: [row("Programs", () => muted())] }];
    const marks: Partial<Record<Level, string>> = {
      "+2": "SEE grade sheet", "A Level": "SEE grade sheet", Diploma: "SEE grade sheet",
      Bachelor: "SEE and +2 transcripts", Master: "SEE, +2 and Bachelor transcripts",
    };
    const papers = marks[program.level];
    const afterSchool = program.level === "Bachelor" || program.level === "Master";
    return [
      {
        head: program.name,
        rows: [
          row("Affiliation", forProgram((_, c) => value(c.affiliation))),
          row("Minimum grade", forProgram((p) => (p.eligibility ? value(p.eligibility) : muted("Contact college")))),
          row("Seats", forProgram((p) => (p.seats ? value(seatText(p)) : muted("Contact college")))),
          row("Forms open", forProgram((p) => (p.opens ? value(p.opens) : muted("Contact college")))),
          row("Last date to apply", forProgram((p) => (p.deadline ? value(p.deadline) : muted("Contact college")))),
        ],
      },
      ...(papers
        ? [{
            head: "Papers to bring",
            sub: "usually asked for, check with the college",
            rows: [
              row("Marksheets", forProgram(() => value(papers))),
              row("Certificates", forProgram((): Cell => ({
                kind: "text", text: "Character certificate",
                sub: afterSchool ? "Migration certificate if you change board" : undefined,
              }))),
              row("Identity", forProgram(() => value(afterSchool ? "Citizenship or birth certificate" : "Birth certificate"))),
            ],
          }]
        : []),
    ];
  }

  if (tab === "career") {
    return [
      ratings(CAREER_RATINGS),
      {
        head: "Alumni",
        rows: [
          row("Where graduates are now", (c): Cell =>
            c.alumni.length
              ? { kind: "list", items: c.alumni.slice(0, 5).map((a) => [a.name, a.job].filter(Boolean).join(", ")) }
              : muted(),
          ),
        ],
      },
    ];
  }

  if (tab === "reviews") {
    const deepest = Math.min(pick.reviews ?? Infinity, Math.max(0, ...colleges.map((c) => c.reviews.length)));
    return [
      ratings(OVERVIEW_RATINGS),
      {
        head: "Reviews",
        rows: [
          row("Stars", (c): Cell => {
            if (!c.reviews.length) return muted("No reviews yet");
            const counts = [5, 4, 3, 2, 1].map((n) => c.reviews.filter((r) => Math.round(r.rating) === n).length);
            return { kind: "stars", counts, total: c.reviews.length };
          }),
          ...Array.from({ length: deepest }, (_, i) =>
            row(`Review ${i + 1}`, (c): Cell =>
              c.reviews[i] ? { kind: "review", review: c.reviews[i] } : muted(i ? "No more reviews" : "No review yet"),
            ),
          ),
          row("Studied here?", (): Cell => ({ kind: "write-review" })),
        ],
      },
    ];
  }

  return [
    { rows: [row("Campus photos", (c) => (c.photos.length ? { kind: "photos", urls: c.photos } : muted("No photos added yet")))] },
  ];
}
