import { entityPath } from "@/lib/seo/entityPath";
import type { MetadataRoute } from "next"
import { resourcePath } from "@/components/studyResources/resourceSeo"
import { hasNoEntrances, isAdmissionLevelEmpty } from "@/lib/seo/emptyLists"

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://studsphere.com"
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

// Regenerated hourly. Without this the file is frozen at build time, so one
// failed API call during a deploy drops those URLs until the next deploy.
export const revalidate = 3600

type RouteDef = {
  path: string
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"
  priority?: number
}

const STATIC_ROUTES: RouteDef[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0 },
  { path: "/about-us", changeFrequency: "monthly", priority: 0.8 },
  { path: "/admissions", changeFrequency: "daily", priority: 0.8 },
  { path: "/blogs", changeFrequency: "daily", priority: 0.9 },
  { path: "/campus-forum", changeFrequency: "daily", priority: 0.7 },
  { path: "/careers", changeFrequency: "weekly", priority: 0.6 },
  { path: "/college-recommender", changeFrequency: "monthly", priority: 0.7 },
  { path: "/compare-colleges", changeFrequency: "weekly", priority: 0.7 },
  { path: "/contact-us", changeFrequency: "monthly", priority: 0.6 },
  { path: "/counseling", changeFrequency: "weekly", priority: 0.7 },
  { path: "/course-finder", changeFrequency: "daily", priority: 0.8 },
  { path: "/downloads", changeFrequency: "weekly", priority: 0.6 },
  { path: "/find-college", changeFrequency: "daily", priority: 0.9 },
  { path: "/institution-zone", changeFrequency: "monthly", priority: 0.6 },
  { path: "/institution-zone/pricing", changeFrequency: "monthly", priority: 0.5 },
  { path: "/media-press", changeFrequency: "weekly", priority: 0.6 },
  { path: "/news", changeFrequency: "daily", priority: 0.9 },
  { path: "/our-story", changeFrequency: "monthly", priority: 0.6 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/partners", changeFrequency: "monthly", priority: 0.6 },
  { path: "/scholarship-apply", changeFrequency: "weekly", priority: 0.7 },
  { path: "/scholarship-apply/project-shiksha", changeFrequency: "weekly", priority: 0.7 },
  { path: "/scholarship-finder", changeFrequency: "daily", priority: 0.9 },
  { path: "/scholarship-provider", changeFrequency: "monthly", priority: 0.5 },
  { path: "/scholarship-recommender", changeFrequency: "monthly", priority: 0.7 },
  { path: "/sphere-ai", changeFrequency: "monthly", priority: 0.7 },
  { path: "/study-resources/study-notes", changeFrequency: "daily", priority: 0.8 },
  { path: "/study-resources/past-questions", changeFrequency: "daily", priority: 0.8 },
  { path: "/study-resources/model-questions", changeFrequency: "daily", priority: 0.8 },
  { path: "/study-resources/syllabus", changeFrequency: "daily", priority: 0.8 },
  { path: "/study-resources/video-lectures", changeFrequency: "daily", priority: 0.8 },
  { path: "/study-resources/mock-test", changeFrequency: "daily", priority: 0.8 },
  { path: "/team", changeFrequency: "monthly", priority: 0.6 },
  { path: "/universities/nepali", changeFrequency: "weekly", priority: 0.8 },
  { path: "/universities/foreign", changeFrequency: "weekly", priority: 0.8 },
  { path: "/volunteer", changeFrequency: "monthly", priority: 0.6 },
  { path: "/write-review", changeFrequency: "monthly", priority: 0.5 },
]

const ADMISSION_LEVELS = ["high-school", "diploma", "bachelor", "master", "a-level"]

// The course list is several MB and takes around 10s.
const FETCH_TIMEOUT_MS = 30_000
const MAX_PAGES = 100

type Row = {
  id?: number | string
  slug?: string
  title?: string
  resource_type?: string
  status?: string
  published?: boolean
  created_at?: string
  updated_at?: string
  published_at?: string
}

/** Throws on failure: during revalidation that keeps the last good sitemap. */
async function fetchData(path: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE_URL}/api/v1/${path}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`sitemap: ${path} returned ${res.status}`)
  return (await res.json())?.data ?? {}
}

/** Every row of a list. `limit` must not exceed what the endpoint honours. */
async function fetchAll(path: string, key: string, limit?: number): Promise<Row[]> {
  const rows: Row[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await fetchData(limit ? `${path}?page=${page}&limit=${limit}` : path)
    const batch = (data[key] ?? []) as Row[]
    rows.push(...batch)
    if (!limit || batch.length < limit) break
  }
  return rows
}

const isPublic = (row: Row) =>
  row.published !== false && (!row.status || ["published", "active", "open"].includes(row.status.toLowerCase()))

function entries(rows: Row[], path: (row: Row) => string | number | null | undefined): MetadataRoute.Sitemap {
  return rows.flatMap((row) => {
    const segment = path(row)
    if (!segment) return []
    const when = new Date(row.updated_at || row.published_at || row.created_at || "")
    return [{
      url: `${BASE_URL}${segment}`,
      // Omitted rather than faked when the record carries no usable date.
      ...(Number.isNaN(when.getTime()) ? {} : { lastModified: when }),
    }]
  })
}

const under = (base: string, segment: string | number | undefined) =>
  segment ? `${base}/${segment}` : null

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lists = [
    fetchAll("institutions/public", "institutions", 50).then((r) =>
      entries(r, (x) => x.id ? entityPath("/find-college", `inst_${x.id}`, (x as { institution_name?: string }).institution_name) : null)),
    fetchAll("education/courses", "courses").then((r) =>
      entries(r, (x) => x.id ? entityPath("/course-finder", x.id, x.title) : null)),
    fetchAll("universities", "universities").then((r) =>
      entries(r, (x) => x.id ? entityPath("/universities", x.id, (x as { name?: string }).name) : null)),
    fetchAll("education/scholarships", "scholarships").then((r) =>
      entries(r, (x) => under("/scholarship-finder", x.slug || x.id))),
    fetchAll("education/news", "news", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/news", x.slug || x.id))),
    // Institution slugs already carry the `inst-` prefix.
    fetchAll("institutions/public/news", "news", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/news", x.slug || (x.id && `inst-${x.id}`)))),
    fetchAll("education/blogs", "blogs", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/blogs", x.slug || x.id))),
    fetchAll("public/blogs", "blogs", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/blogs", (x.slug || x.id) && `provider-${x.slug || x.id}`))),
    fetchAll("institutions/public/blogs", "blogs", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/blogs", x.slug || (x.id && `inst-${x.id}`)))),
    fetchAll("education/events", "events", 50).then((r) =>
      entries(r.filter(isPublic), (x) => under("/events", x.slug || x.id))),
    fetchAll("institutions/public/events", "events", 50).then((r) =>
      entries(r, (x) => under("/events", x.id && `inst-${x.id}`))),
    fetchAll("study-resources", "study_resources", 100).then((r) =>
      entries(r as Row[], (x) => resourcePath(x as Parameters<typeof resourcePath>[0]))),
  ]

  // A failed list must not replace a good sitemap with a partial one, except
  // during the build, where there is no earlier copy and throwing fails the deploy.
  const building = process.env.NEXT_PHASE === "phase-production-build"
  const results = await Promise.all(
    lists.map((list) => (building ? list.catch(() => [] as MetadataRoute.Sitemap) : list)),
  )

  return [
    ...STATIC_ROUTES.map((route) => ({
      url: `${BASE_URL}${route.path}`,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...(await hasNoEntrances() ? [] : [{ url: `${BASE_URL}/entrance` }]),
    ...(await Promise.all(ADMISSION_LEVELS.map(isAdmissionLevelEmpty))).flatMap((empty, i) =>
      empty ? [] : [{ url: `${BASE_URL}/admissions/${ADMISSION_LEVELS[i]}` }],
    ),
    ...(results.flat().some((e) => e.url.startsWith(`${BASE_URL}/events/`))
      ? [{ url: `${BASE_URL}/events` }]
      : []),
    ...results.flat(),
  ]
}
