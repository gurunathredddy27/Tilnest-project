"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuditAlerts from "@/components/auth/dashboard/AuditAlerts";
import SmartflowPanel from "@/components/auth/dashboard/SmartflowPanel";
import GHGSummary from "@/components/auth/dashboard/GHGSummary";
import QuickActions from "@/components/auth/dashboard/QuickActions";
import TopNavbar from "@/components/auth/dashboard/TopNavbar";

function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match?.[1];
}

export default function DashboardHome() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    const cookieRole = getCookie("role");
    const cookieOnboarding = getCookie("onboardingCompleted");
    const cookieOrgMapping = getCookie("orgMappingCompleted");

    // Email/password users have role in cookie but no NextAuth session
    if (cookieRole && !session) {
      const onboardingDone = cookieOnboarding === "true";
      const orgMappingDone = cookieOrgMapping === "true";
      if (cookieRole === "MASTER") router.push("/dashboard/master");
      else if (cookieRole === "CONSULTANT") router.push("/dashboard/consultant");
      else if (cookieRole === "CLIENT") {
        if (onboardingDone && orgMappingDone) router.push("/dashboard/client");
        else if (onboardingDone) router.push("/org-mapping");
        else router.push("/onboarding");
      } else if (cookieRole === "EMPLOYEE") router.push("/dashboard/employee");
      else router.push("/login");
      return;
    }

    // SSO users have NextAuth session
    if (status === "loading") return;

    const role = (session?.user as any)?.role;
    const onboardingCompleted = (session?.user as any)?.onboardingCompleted;
    const orgMappingCompleted = (session?.user as any)?.orgMappingCompleted;

    if (role) {
      document.cookie = `role=${role}; path=/`;
      document.cookie = `company=default-company; path=/`;
      document.cookie = `onboardingCompleted=${!!onboardingCompleted}; path=/`;
      document.cookie = `orgMappingCompleted=${!!orgMappingCompleted}; path=/`;

      if (role === "MASTER") router.push("/dashboard/master");
      else if (role === "CONSULTANT") router.push("/dashboard/consultant");
      else if (role === "CLIENT") {
        if (onboardingCompleted && orgMappingCompleted) router.push("/dashboard/client");
        else if (onboardingCompleted) router.push("/org-mapping");
        else router.push("/onboarding");
      } else if (role === "EMPLOYEE") router.push("/dashboard/employee");
      else router.push("/login");
      return;
    }

    // No auth found — let page render (middleware will redirect if needed)
  }, [session, status, router]);

  return (
    <div className="min-h-screen bg-[#f6f8f7]">
      <TopNavbar />
      <div className="flex gap-4 p-4">
        <div className="w-[68%] flex flex-col gap-4">
          <AuditAlerts />
          <SmartflowPanel />
        </div>
        <div className="w-[32%] flex flex-col gap-4">
          <GHGSummary />
          <QuickActions />
        </div>
      </div>
    </div>
  );
}