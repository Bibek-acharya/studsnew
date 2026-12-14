import {
  getStudyResourceCategoryByApiType,
  isApiStudyResourceType,
} from "./studyResourceCategories";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://studsphere.com";

/** Lower-case, hyphenated, ASCII-only, short enough to read in a URL. */
export function slugify(text: string, max = 60): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

/** The URL segment for one resource: `42-bca-first-semester-mathematics`. */
export function resourceSegment(resource: { id: number; title: string }): string {
  const slug = slugify(resource.title);
  return slug ? `${resource.id}-${slug}` : String(resource.id);
}

/** The id from a segment, or null when the segment does not start with one. */
export function resourceIdFromSegment(segment: string): number | null {
  const match = /^(\d+)(?:-|$)/.exec(segment);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** The page for one resource, or null for a type that has no collection. */
export function resourcePath(resource: {
  id: number;
  title: string;
  resource_type: string;
}): string | null {
  if (!isApiStudyResourceType(resource.resource_type)) return null;
  const category = getStudyResourceCategoryByApiType(resource.resource_type);
  return `${category.href}/${resourceSegment(resource)}`;
}

/** ISO 8601 duration (PT1H2M3S) for schema.org, or undefined when unknown. */
export function isoDuration(seconds?: number | null): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${sec || (!h && !m) ? `${sec}S` : ""}`;
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}
