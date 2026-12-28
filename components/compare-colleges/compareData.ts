import { apiService, getImageUrl, type College } from "@/services/api";

export const LEVELS = ["+2", "A Level", "Diploma", "Bachelor", "Master", "Other"] as const;
export type Level = (typeof LEVELS)[number];

export interface Program {
  key: string;
  name: string;
  level: Level;
  duration: string;
  fee: string;
  eligibility: string;
  seats: number;
  opens: string;
  deadline: string;
}

export interface CompareReview {
  rating: number;
  ratings: Record<string, number>;
  likes: string;
  dislikes: string;
  program: string;
  date: string;
}

export interface CompareCollege {
  /** Negative for an institution account with no college row: the two tables share numbers. */
  id: number;
  institutionId: number;
  name: string;
  location: string;
  type: string;
  established: string;
  students: string;
  affiliation: string;
  verified: boolean;
  logo: string;
  rating: number;
  reviewCount: number;
  programs: Program[];
  facilities: { name: string; detail: string }[];
  scholarships: { title: string; value: string; deadline: string }[];
  photos: string[];
  reviews: CompareReview[];
  alumni: { name: string; job: string }[];
}

export interface PopularPair {
  pair: [PopularCollege, PopularCollege];
  common: string;
}
type PopularCollege = Pick<CompareCollege, "id" | "name" | "logo" | "location">;

export interface CollegeOption {
  id: number;
  institutionId?: number;
  name: string;
  location: string;
  logo: string;
}

type Raw = Record<string, unknown>;

const text = (...values: unknown[]): string => {
  for (const value of values) {
    if ((typeof value === "string" || typeof value === "number") && String(value).trim()) {
      return String(value).trim();
    }
  }
  return "";
};

/** Profile fields arrive as arrays, JSON strings or null, depending on who saved them. */
const list = (value: unknown): unknown[] => {
  if (typeof value === "string") {
    try {
      return list(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value.filter(Boolean) : [];
};

const asRaw = (item: unknown): Raw => (typeof item === "object" && item ? (item as Raw) : { name: item });

const date = (value: unknown): string => {
  const raw = text(value);
  const parsed = new Date(raw);
  // Go sends year 1 for an unset time.
  if (raw.startsWith("0001-")) return "";
  return /^\d{4}-\d{2}-\d{2}/.test(raw) && !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : raw;
};

const nameKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9+]/g, "");

export function levelOf(level: string, name: string): Level {
  for (const value of [level, name]) {
    if (/\+2|higher secondary|plus two|grade 1[12]/i.test(value)) return "+2";
    if (/\ba[\s-]?levels?\b/i.test(value)) return "A Level";
    if (/diploma|ctevt|\bpcl\b/i.test(value) && !/post\s?-?graduate/i.test(value)) return "Diploma";
    if (/^(bachelor|under\s?-?graduate)/i.test(value) || /^(B\.?\s?[A-Z]|MBBS|LL\.?B)/.test(value)) return "Bachelor";
    if (/^(master|post\s?-?graduate)/i.test(value) || /^(M\.?\s?[A-Z]|LL\.?M)/.test(value)) return "Master";
  }
  return "Other";
}

/** Rupees, or null when the text is not one plain total ("Rs 2,500 a month", "2-3 lakh"). */
export function parseFee(fee: string): number | null {
  if (/month|semester|\bsem\b|year|annual|installment/i.test(fee)) return null;
  const numbers = fee.replace(/,/g, "").match(/\d+(\.\d+)?/g);
  if (numbers?.length !== 1) return null;
  const amount = Number(numbers[0]) * (/lakh|lac\b/i.test(fee) ? 100_000 : 1);
  return amount > 0 ? amount : null;
}

/** The first source that names any program wins: later ones repeat it with less detail. */
export function toPrograms(...sources: unknown[]): Program[] {
  for (const source of sources) {
    const programs = new Map<string, Program>();
    for (const item of list(source).map(asRaw)) {
      const name = text(item.courseName, item.globalCourseTitle, item.title, item.name);
      const key = nameKey(name);
      if (!key || programs.has(key)) continue;
      const fee = text(item.feesText, item.fees, item.fee);
      programs.set(key, {
        key,
        name,
        level: levelOf(text(item.level), name),
        duration: text(item.duration),
        fee: /^\d+(\.\d+)?$/.test(fee) ? `Rs ${Number(fee).toLocaleString("en-IN")}` : fee,
        eligibility: text(item.eligibility),
        seats: parseInt(text(item.seats, item.capacity), 10) || 0,
        opens: date(item.applicationDate),
        deadline: "",
      });
    }
    if (programs.size) return [...programs.values()];
  }
  return [];
}

const photoUrls = (gallery: unknown): string[] =>
  list(gallery)
    .map((item) => text(asRaw(item).url, asRaw(item).src, typeof item === "string" ? item : ""))
    .filter((url) => url && !/^(blob|data):/.test(url))
    .map(getImageUrl);

export function toCompareCollege(college: College, profile: Raw | null): CompareCollege {
  const programs = toPrograms(
    profile?.courses_data,
    college.courses,
    profile?.institution_programs,
    college.offered_programs,
    college.featured_programs,
  );
  let admission: Raw = {};
  try {
    const raw = profile?.admission_page_data;
    admission = ((typeof raw === "string" ? JSON.parse(raw) : raw) as Raw) || {};
  } catch {
    // An unreadable admission page only costs the dates.
  }
  for (const item of list(admission.programs_data).map(asRaw)) {
    const program = programs.find((p) => p.key === nameKey(text(item.title)));
    if (!program) continue;
    program.opens ||= date(item.openDate);
    program.deadline = date(item.deadline);
  }

  const details = new Map(
    list(profile?.facilities_data)
      .map(asRaw)
      .map((f) => [text(f.heading, f.title, f.name), text(f.description, f.desc)] as const),
  );
  const facilities = [...new Set(list(college.amenities).map((f) => text(asRaw(f).name, asRaw(f).title)))]
    .filter(Boolean)
    .map((name) => ({ name, detail: details.get(name) ?? "" }));

  const affiliation = text(college.affiliation, college.non_university_affiliation);
  return {
    id: college.id || -(college.institution_id ?? 0),
    institutionId: college.institution_id ?? 0,
    name: college.name,
    location: text(college.location),
    type: text(college.type),
    established: text(college.established),
    students: text(college.students),
    // The API's placeholder when only university IDs are stored.
    affiliation: affiliation.startsWith("University IDs") ? "" : affiliation,
    verified: !!college.verified,
    logo: college.image_url ? getImageUrl(college.image_url) : "",
    rating: college.rating ?? 0,
    reviewCount: college.reviews ?? 0,
    programs,
    facilities,
    scholarships: list(college.scholarships)
      .map(asRaw)
      .map((s) => ({ title: text(s.title, s.name), value: text(s.value, s.coverage), deadline: date(s.deadline) }))
      .filter((s) => s.title),
    photos: photoUrls(college.gallery),
    reviews: list(college.college_reviews)
      .map(asRaw)
      .map((r) => ({
        rating: Number(r.rating) || 0,
        ratings: (r.ratings as Record<string, number>) ?? {},
        likes: text(r.likes),
        dislikes: text(r.dislikes),
        program: text(r.program),
        date: date(r.created_at),
      })),
    alumni: list(profile?.alumni_data)
      .map(asRaw)
      .map((a) => ({ name: text(a.name), job: text(a.job) }))
      .filter((a) => a.name),
  };
}

/** Loads one to three colleges. Throws when one does not exist. */
export async function loadComparison(ids: number[]): Promise<CompareCollege[]> {
  // shortcut: the endpoint takes two IDs, so a third college fetches the first one twice; give it an ID list if comparisons grow.
  const others = ids.length > 1 ? ids.slice(1) : ids;
  const pairs = await Promise.all(others.map((id) => apiService.compareColleges(ids[0], id)));
  const colleges = [pairs[0].data.college1, ...pairs.map((pair) => pair.data.college2)].slice(0, ids.length);
  return Promise.all(
    colleges.map(async (college) => {
      // The comparison only names each course. Fees, seats and grades are on the public profile.
      const profile = college.institution_id
        ? await apiService.getPublicInstitutionById(college.institution_id).then(
            (res) => res?.data as Raw,
            () => null,
          )
        : null;
      return toCompareCollege(college, profile);
    }),
  );
}

export const nameList = (names: string[], max: number) =>
  names.slice(0, max).join(", ") + (names.length > max ? ` and ${names.length - max} more` : "");

export function commonPrograms(a: Program[], b: Program[]): string {
  if (!a.length || !b.length) return "See them side by side";
  const shared = a.filter((p) => b.some((q) => q.key === p.key)).map((p) => p.name);
  return shared.length ? `Both offer ${nameList(shared, 2)}` : "Different programs, see them side by side";
}

export async function loadPopularComparisons(): Promise<PopularPair[]> {
  const popular = await apiService.getPopularComparisons(6);
  const pairs = await Promise.all(
    (popular?.data ?? []).map(async ({ college1_id, college2_id }) => {
      try {
        // Also resolves old records that stored an institution ID.
        const { data } = await apiService.compareColleges(college1_id, college2_id);
        const [a, b] = [toCompareCollege(data.college1, null), toCompareCollege(data.college2, null)];
        const brief = ({ id, name, logo, location }: CompareCollege) => ({ id, name, logo, location });
        return a.id === b.id
          ? null
          : ({ pair: [brief(a), brief(b)], common: commonPrograms(a.programs, b.programs) } as PopularPair);
      } catch {
        return null; // One of the two has been removed.
      }
    }),
  );
  // Records from before institutions had negative IDs can repeat a pair.
  const unique = new Map<string, PopularPair>();
  for (const found of pairs) {
    const key = found?.pair.map((college) => college.id).sort().join();
    if (found && key && !unique.has(key)) unique.set(key, found);
  }
  return [...unique.values()];
}

/** Colleges from both the catalogue and the institution accounts, without repeats. */
export async function searchColleges(query: string, level: string): Promise<CollegeOption[]> {
  const [colleges, institutions] = await Promise.all([
    apiService.getColleges({ search: query, academic: level, pageSize: 10, page: 1 }),
    apiService.getPublicInstitutions({ search: query, academic: level, limit: 10 }),
  ]);
  const claimed = list(institutions?.data?.institutions).map(asRaw);
  const claimedIds = new Set(claimed.map((inst) => Number(inst.college_id)));
  const catalogue = (colleges as { data?: { colleges?: College[] } })?.data?.colleges ?? [];
  const logo = (url: string) => (url ? getImageUrl(url) : "");
  return [
    ...claimed.map((inst) => ({
      id: Number(inst.college_id) || -Number(inst.id),
      institutionId: Number(inst.id),
      name: text(inst.institution_name),
      location: text(inst.district, inst.location),
      logo: logo(text(inst.logo_url, inst.card_image_url)),
    })),
    ...catalogue
      .filter((college) => !claimedIds.has(college.id))
      .map((college) => ({
        id: college.id,
        name: college.name,
        location: text(college.location),
        logo: logo(text(college.image_url)),
      })),
  ];
}
