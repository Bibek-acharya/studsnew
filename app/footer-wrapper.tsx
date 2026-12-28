"use client";

import { isMockTestExamPath } from "@/lib/mockTestAttempt";
import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import { HIDDEN_BY_FULLSCREEN } from "@/lib/fullscreen";

export default function FooterWrapper() {
  const pathname = usePathname();

  // Hide the global footer for specific routes
  const hideGlobalFooter =
    pathname.startsWith("/scholarship-provider") ||
    pathname.startsWith("/institution-zone") ||
    pathname.startsWith("/user/dashboard") ||
    pathname.startsWith("/superadmin") ||
    pathname.startsWith("/scholarship-recommender") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/onboarding" ||
    isMockTestExamPath(pathname) ||
    pathname === "/sphere-ai" ||
    pathname === "/map";

  if (hideGlobalFooter) {
    return null;
  }

  return <div className={HIDDEN_BY_FULLSCREEN}><Footer /></div>;
}
