import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchColleges } from "./compareData";

/** Matches for what is typed so far. An empty query lists the first colleges. */
export function useCollegeSearch(query: string, level: string, enabled: boolean) {
  const [settled, setSettled] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const search = settled.trim();
  const result = useQuery({
    queryKey: ["compare-college-search", search, level],
    queryFn: () => searchColleges(search, level),
    enabled,
    retry: 1,
  });
  return {
    options: result.data ?? [],
    searching: result.isPending || query !== settled,
    failed: result.isError,
  };
}
