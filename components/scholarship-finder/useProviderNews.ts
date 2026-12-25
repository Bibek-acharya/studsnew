"use client";

import { useEffect, useState } from "react";
import { getPublicNews } from "@/services/scholarshipProviderApi";

/** This scholarship provider's news; empty until loaded. */
export function useProviderNews(scholarship: { provider_id?: number; provider?: string }) {
  const [news, setNews] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    const pid = scholarship.provider_id;
    const name = scholarship.provider?.toLowerCase().split("|")[0].trim();
    setNews([]);
    if (!pid && !name) return;
    getPublicNews(1, 50)
      .then((data) => {
        if (!mounted) return;
        setNews(
          (data?.news || []).filter((n: any) =>
            pid ? n.provider_id === pid : n.published_by?.toLowerCase().includes(name),
          ),
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [scholarship.provider_id, scholarship.provider]);

  return news;
}
