import { cache } from "react";
import {
  getStudyResourceCategory,
  type StudyResourceCategory,
} from "@/components/studyResources/studyResourceCategories";
import {
  resourceIdFromSegment,
  resourcePath,
} from "@/components/studyResources/resourceSeo";
import {
  studyResourcesApi,
  type StudyResource,
} from "@/services/studyResourcesApi";

export interface LoadedResource {
  resource: StudyResource;
  category: StudyResourceCategory;
  /** The one canonical path, which may differ from the URL requested. */
  path: string;
}

/**
 * One resource for a `/study-resources/<category>/<id>-<slug>` URL, or null.
 * Null when the id is bad, the resource is missing or unpublished (the API
 * 404s drafts), or it belongs to another collection than the URL claims.
 * Cached per request so the metadata and the page share one fetch.
 */
export const loadResource = cache(
  async (categorySlug: string, segment: string): Promise<LoadedResource | null> => {
    const category = getStudyResourceCategory(categorySlug);
    const id = resourceIdFromSegment(segment);
    if (!category || !category.apiType || id === null) return null;
    try {
      const resource = await studyResourcesApi.getStudyResource(id);
      if (!resource || resource.resource_type !== category.apiType) return null;
      const path = resourcePath(resource);
      return path ? { resource, category, path } : null;
    } catch {
      return null;
    }
  },
);
