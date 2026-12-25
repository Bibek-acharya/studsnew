import type { MetadataRoute } from "next"

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://studsphere.com"

export default function robots(): MetadataRoute.Robots {
  return {
    // /login and /register stay crawlable so Google can see their noindex header.
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/superadmin/",
          "/user/dashboard/",
          "/institution-zone/dashboard/",
          "/api/",
          "/auth/",
          "/onboarding",
          "/forgot-password",
          "/verify",
          "/search",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
