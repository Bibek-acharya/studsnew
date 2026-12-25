import CampusForumPage from "@/components/campus-forum/CampusForumPage";
import type { ForumPost } from "@/services/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** The public first page. Signed-in visitors' feed replaces it on mount. */
async function fetchPosts(): Promise<ForumPost[] | undefined> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/forum/posts?limit=10`, { next: { revalidate: 300 } });
    if (!res.ok) return undefined;
    return (await res.json())?.data?.posts;
  } catch {
    return undefined;
  }
}

export default async function CampusForumRoute() {
  return <CampusForumPage initialPosts={await fetchPosts()} />;
}
