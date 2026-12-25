import type { NextConfig } from "next";

/**
 * Areas that are behind a login or are transactional. robots.txt already asks
 * crawlers to stay out, but a blocked URL can still be listed from a link; an
 * X-Robots-Tag header marks it noindex regardless of whether each layout is a
 * server component that could export metadata.
 */
const NOINDEX_SOURCES = [
  "/admin/:path*",
  "/superadmin/:path*",
  "/user/dashboard/:path*",
  "/institution-zone/dashboard/:path*",
  "/scholarship-provider/dashboard/:path*",
  "/login",
  "/register",
  "/verify",
  "/onboarding",
  "/forgot-password",
  "/auth/:path*",
  "/scholarship-pay/:path*",
];

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      {
        source: "/study-resources",
        destination: "/study-resources/study-notes",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      ...NOINDEX_SOURCES.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      // Files in public/ keep their names across deploys, so a day, not forever.
      {
        source: "/:path*.(png|jpg|jpeg|webp|avif|svg|ico|woff2)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "connect-src 'self' https://api.studsphere.com https://ai.studsphere.com wss://ai.studsphere.com http://localhost:8080 ws://localhost:8080 https://placehold.co https://images.unsplash.com https://api.qrserver.com;",
          },
        ],
      },
    ];
  },
  images: {
    // Uploads never change under the same name; keep the resized copy.
    minimumCacheTTL: 2_592_000,
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      { protocol: "https", hostname: "i.pravatar.cc" },
      { protocol: "https", hostname: "ui-avatars.com" },
      { protocol: "https", hostname: "i.pinimg.com" },
      { protocol: "https", hostname: "media.edusanjal.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "kist.edu.np" },
      { protocol: "https", hostname: "trinity.edu.np" },
      { protocol: "https", hostname: "www.trinity.edu.np" },
      { protocol: "https", hostname: "advancefoundation.edu.np" },
      { protocol: "https", hostname: "goldengateintl.com" },
      { protocol: "https", hostname: "www.goldengateintl.com" },
      { protocol: "https", hostname: "media.w3.org" },
      { protocol: "https", hostname: "projectshiksha.hundredgroupnepal.org" },
      { protocol: "https", hostname: "sowersaction.org.np" },
      { protocol: "https", hostname: "api.qrserver.com" },
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "api.studsphere.com" },
      { protocol: "https", hostname: "ai.studsphere.com" },
    ],
  },
  allowedDevOrigins: ["petersburg-inside-grande-llp.trycloudflare.com"],
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@phosphor-icons/react",
      "react-icons",
      "date-fns",
      "framer-motion",
    ],
  },
};

export default nextConfig;
