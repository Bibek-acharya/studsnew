import { fetchPublicBlogs, BlogEntry } from "@/services/blogApi";
import { getPublicBlogs } from "@/services/scholarshipProviderApi";
import { getPublicInstitutionBlogs } from "@/services/institutionBlogsApi";

// DOMParser is browser-only, and server and client excerpts must match.
export const stripTags = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** Blogs from the three sources. Runs on the server and in the browser. */
export async function loadBlogs(category?: string): Promise<BlogEntry[]> {
  const result = await fetchPublicBlogs({ page: 1, limit: 50, category });
  let allBlogs: BlogEntry[] = result.blogs;

  try {
    const providerData = await getPublicBlogs(1, 50);
    if (providerData?.blogs && providerData.blogs.length > 0) {
      const providerBlogs = providerData.blogs.map(
        (b: any): BlogEntry => ({
          id: b.id,
          title: b.title,
          slug: b.slug
            ? `provider-${b.slug}`
            : `provider-${(b.title || "").toLowerCase().replace(/\s+/g, "-")}`,
          excerpt: stripTags(b.content || "").slice(0, 200) || "",
          content: b.content || "",
          image: b.image_url || "",
          author: b.author || "Provider",
          category: category || "Others",
          tags: [],
          read_time: "3 min",
          featured: false,
          published: b.status === "published",
          views: b.views || 0,
          created_at: b.published_at || b.created_at,
        }),
      );

      allBlogs = [...allBlogs, ...providerBlogs];
    }
  } catch {
    // Provider blogs fetch failed
  }

  try {
    const instData = await getPublicInstitutionBlogs(1, 50);
    if (instData?.blogs && instData.blogs.length > 0) {
      const instBlogs = instData.blogs.map((b: any): BlogEntry => ({
        id: b.id,
        title: b.title,
        slug:
          b.slug ||
          `inst-${(b.title || "").toLowerCase().replace(/\s+/g, "-")}`,
        excerpt:
          stripTags(b.excerpt || b.content || "").slice(0, 200) || "",
        content: b.content || "",
        image: b.image || "",
        author: b.author || "Institution",
        category: category || "Others",
        tags: [],
        read_time: b.read_time || "3 min",
        featured: false,
        published: b.status === "published",
        views: b.views || 0,
        created_at: b.published_at || b.created_at,
      }));
      allBlogs = [...allBlogs, ...instBlogs];
    }
  } catch {
    // Institution blogs fetch failed
  }
  return allBlogs;
}
