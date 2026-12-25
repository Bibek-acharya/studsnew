import { getPublicNews } from "@/services/scholarshipProviderApi";
import { apiService } from "@/services/api";
import { fetchAllPages } from "@/services/fetchAllPages";

export interface NewsArticle {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  image: string;
  author: string;
  date: string;
  readTime: string;
  source: string;
  tags: string[];
  featured?: boolean;
}

/** Every news item from the three sources. Runs on the server and in the browser. */
export async function loadNews(): Promise<NewsArticle[]> {
  let news: NewsArticle[] = [];
  try {
    const providerNews = await fetchAllPages<any>(
      async (page, limit) =>
        (await getPublicNews(page, limit))?.news || [],
    );
    if (providerNews.length > 0) {
      news = providerNews.map((n: any): NewsArticle => ({
        id: `provider-${n.id}`,
        title: n.title,
        excerpt: n.short_desc || "",
        content: n.content || n.short_desc || "",
        category: n.news_type || "News",
        image: n.image_url || "",
        author: n.published_by || "Provider",
        date: n.publish_date || new Date(n.created_at).toLocaleDateString(),
        readTime: "3 min",
        source: n.published_by || "Provider",
        tags: n.tags || [],
      }));
    }
  } catch (e) {
    console.warn("Failed to fetch provider news:", e);
  }
  try {
    const instNews = await fetchAllPages<any>(async (page, limit) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"}/api/v1/institutions/public/news?page=${page}&limit=${limit}`,
      );
      return (await res.json())?.data?.news || [];
    });
    if (instNews.length > 0) {
      const mapped = instNews.map((n: any): NewsArticle => ({
        id: `inst-${n.id}`,
        slug: n.slug || `inst-${n.id}`,
        title: n.title,
        excerpt: n.short_desc || "",
        content: n.content || n.short_desc || "",
        category: n.news_type || "News",
        image: n.image_url || "",
        author: n.published_by || "Institution",
        date: n.publish_date || n.published_at || n.created_at || "",
        readTime: "3 min",
        source: n.published_by || "Institution",
        tags: n.tags || [],
      }));
      news = [...news, ...mapped];
    }
  } catch (e) {
    console.warn("Failed to fetch institution news:", e);
  }
  try {
    const eduNews = await fetchAllPages<any>(
      async (page, limit) =>
        (await apiService.getEducationNews({ page, limit }))?.data?.news ||
        [],
    );
    if (eduNews.length > 0) {
      const mapped = eduNews.map((n: any): NewsArticle => ({
        id: `edu-${n.id}`,
        slug: n.slug,
        title: n.title,
        excerpt: n.excerpt || "",
        content: n.content || "",
        category: n.category || "News",
        image: n.image || "",
        author: n.author || "Admin",
        date: n.date || new Date(n.created_at).toLocaleDateString(),
        readTime: n.readTime || "3 min",
        source: n.source || "Admin",
        tags: n.tags || [],
        featured: n.featured === true,
      }));
      news = [...news, ...mapped];
    }
  } catch (e) {
    console.warn("Failed to fetch education news:", e);
  }
  return news;
}
