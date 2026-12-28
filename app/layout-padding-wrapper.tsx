"use client";

import { isMockTestExamPath } from "@/lib/mockTestAttempt";
import { usePathname } from "next/navigation";

export default function LayoutPaddingWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Route-specific exclusions for global navbar/padding
  const isDashboardRoute =
    pathname.startsWith("/institution-zone") ||
    pathname.startsWith("/scholarship-provider") ||
    pathname.startsWith("/superadmin") ||
    pathname.startsWith("/user/dashboard");

  const hidePaddingRoute =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/onboarding" ||
    isMockTestExamPath(pathname) ||
    pathname === "/sphere-ai";

  return (
    <div
      className={`flex min-h-screen flex-col ${
        isDashboardRoute || hidePaddingRoute
          ? ""
          : "pt-18 xs:pt-20 sm:pt-24 md:pt-34 [body:has(.no-bottom-nav)_&]:pt-0"
      }`}
    >
      {children}
    </div>
  );
}
