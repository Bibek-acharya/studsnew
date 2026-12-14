import type { StudyResource } from "@/services/studyResourcesApi";
import {
  absoluteUrl,
  isoDuration,
  resourcePath,
} from "./resourceSeo";
import type { StudyResourceCategory } from "./studyResourceCategories";

type Json = Record<string, unknown>;

const HOME = { name: "Home", path: "/" };
const HUB = { name: "Study Resources", path: "/study-resources" };

/** BreadcrumbList for Home > Study Resources > ... */
export function breadcrumbJsonLd(
  trail: { name: string; path: string }[],
  includeHub = true,
): Json {
  const items = [HOME, ...(includeHub ? [HUB] : []), ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** The first page of a collection as a schema.org ItemList of links. */
export function collectionJsonLd(
  category: Pick<StudyResourceCategory, "label" | "href" | "description">,
  resources: StudyResource[],
): Json {
  const entries = resources
    .map((r) => ({ r, path: resourcePath(r) }))
    .filter((e): e is { r: StudyResource; path: string } => e.path !== null);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.label,
    description: category.description,
    url: absoluteUrl(category.href),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: entries.length,
      itemListElement: entries.map(({ r, path }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(path),
        name: r.title,
      })),
    },
  };
}

/** One resource: a VideoObject for lectures, a LearningResource otherwise. */
export function resourceJsonLd(
  resource: StudyResource,
  path: string,
  isVideo: boolean,
): Json {
  const url = absoluteUrl(path);
  const rating =
    resource.rating && resource.reviews
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(resource.rating.toFixed(1)),
            ratingCount: resource.reviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {};
  const plain = (resource.description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const common = {
    "@context": "https://schema.org",
    name: resource.title,
    description: plain || resource.title,
    url,
    inLanguage: resource.language || undefined,
    datePublished: resource.created_at || undefined,
    publisher: { "@type": "Organization", name: "Studsphere", url: absoluteUrl("/") },
    ...rating,
  };
  if (isVideo) {
    return {
      ...common,
      "@type": "VideoObject",
      uploadDate: resource.created_at,
      duration: isoDuration(resource.duration_seconds),
      thumbnailUrl: absoluteUrl(`${path}/opengraph-image`),
      interactionStatistic: resource.views
        ? {
            "@type": "InteractionCounter",
            interactionType: { "@type": "WatchAction" },
            userInteractionCount: resource.views,
          }
        : undefined,
    };
  }
  return {
    ...common,
    "@type": "LearningResource",
    learningResourceType: resource.resource_type,
    educationalLevel: resource.level || undefined,
    about: resource.subject || resource.course || undefined,
    ...(resource.pages ? { numberOfPages: resource.pages } : {}),
  };
}
