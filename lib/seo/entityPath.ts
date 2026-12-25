import { slugify } from "@/components/studyResources/resourceSeo";

/** `/find-college/inst_106-bhaktapur-multiple-campus`: the ID finds the record, the name is for readers. */
export function entityPath(base: string, id: string | number, name?: string | null): string {
  const slug = slugify(name ?? "");
  return `${base}/${id}${slug ? `-${slug}` : ""}`;
}

/** The ID at the start of a segment, with or without a name after it. Other segments pass through. */
export function entityId(segment: string): string {
  return /^((?:inst_)?\d+)(?:-|$)/.exec(segment)?.[1] ?? segment;
}

/** `?a=1&b=2` for a page's searchParams, so a redirect keeps tabs and flags. */
export function queryString(params: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      value === undefined ? [] : [value].flat().map((v): [string, string] => [key, v]),
    ),
  ).toString();
  return query ? `?${query}` : "";
}
