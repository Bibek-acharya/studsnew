"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/services/AuthContext";
import { apiService } from "@/services/api";
import { readDraft } from "@/components/onboarding/draft";
import ProjectShikshaPopup from "@/components/project-shiksha/ShikshaPopup";

interface HomeClientWrapperProps {
  children: React.ReactNode;
}

export default function HomeClientWrapper({ children }: HomeClientWrapperProps) {
  const { isAuthenticated, loading, setUser, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !isAuthenticated) return;

    const checkOnboardingStatus = async () => {
      try {
        const response = await apiService.getProfile();
        const profileData = response.data;
        const onboardingCompleted = profileData?.preferences?.onboarding_completed || false;
        const currentStatus = profileData?.preferences?.preferences?.current_status;

        if (currentStatus && user) {
          setUser({ ...user, current_status: currentStatus as string });
        }

        // A draft means they already opened the page and chose to finish later.
        if (profileData?.role === "student" && !onboardingCompleted && !readDraft()) {
          router.push("/onboarding");
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      }
    };

    checkOnboardingStatus();
  }, [isAuthenticated, loading]);

  return (
    <>
      {children}
      <ProjectShikshaPopup />
    </>
  );
}

