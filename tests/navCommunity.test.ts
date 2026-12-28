import { navSections } from "@/components/navigation/config";

test("Blogs and News are separate Community links to their own pages", () => {
  const items = navSections.find(({ key }) => key === "community")?.items ?? [];
  const href = (title: string) => items.find((item) => item.title === title)?.href;
  expect([href("Blogs"), href("News"), href("Blogs & News")]).toEqual(["/blogs", "/news", undefined]);
});
