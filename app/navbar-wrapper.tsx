"use client";

import { isMockTestExamPath } from "@/lib/mockTestAttempt";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import EducationNavbar from "@/components/navigation/EducationNavbar";
import { HIDDEN_BY_FULLSCREEN } from "@/lib/fullscreen";
import { useAuth } from "@/services/AuthContext";
import { routeMap } from "@/components/navigation/config";

export default function NavbarWrapper() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const router = useRouter();

  const hideGlobalNavbar =
    pathname.startsWith("/institution-zone") ||
    pathname.startsWith("/scholarship-provider") ||
    pathname.startsWith("/user/dashboard") ||
    pathname.startsWith("/superadmin") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/onboarding" ||
    isMockTestExamPath(pathname) ||
    pathname === "/sphere-ai" ||
    pathname === "/map";

  const handleNavigate = useCallback(
    (viewKey: string) => {
      const route = routeMap[viewKey as keyof typeof routeMap];
      if (route) {
        router.push(route);
      }
    },
    [router],
  );

  const handleLogout = useCallback(() => {
    logout();
  }, [logout]);

  if (hideGlobalNavbar) {
    return null;
  }

  return (
    <div className={HIDDEN_BY_FULLSCREEN}>
      <EducationNavbar
        user={user}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
