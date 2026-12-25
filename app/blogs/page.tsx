import BlogPage from "@/components/blogs/BlogPage";
import { loadBlogs } from "@/components/blogs/loadBlogs";

export const revalidate = 300;

export default async function BlogsRoutePage() {
  return <BlogPage initialBlogs={await loadBlogs().catch(() => [])} />;
}
