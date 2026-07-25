import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyTokenEdge } from "@/lib/auth-edge";

export async function proxy(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const company = req.cookies.get("company")?.value;
  const onboardingCompleted = req.cookies.get("onboardingCompleted")?.value;
  const orgMappingCompleted = req.cookies.get("orgMappingCompleted")?.value;

  const { pathname } = req.nextUrl;

  // --- API route company/fy context check ---
  if (
    pathname.startsWith("/api/ghg/") ||
    pathname.startsWith("/api/launchpad-") ||
    pathname.startsWith("/api/dashboard-") ||
    pathname.startsWith("/api/dashboard/") ||
    pathname.startsWith("/api/module-access") ||
    pathname.startsWith("/api/smartflow/") ||
    pathname.startsWith("/api/delegation") ||
    pathname.startsWith("/api/delegation-data") ||
    pathname.startsWith("/api/notifications") ||
    pathname.startsWith("/api/employee-tasks")
  ) {
    const companyParam = req.nextUrl.searchParams.get("company");
    const fyParam = req.nextUrl.searchParams.get("fy") || req.nextUrl.searchParams.get("financialYear");

    if (!companyParam && !req.headers.get("x-company")) {
      return NextResponse.json(
        { success: false, error: "Missing company context" },
        { status: 400 }
      );
    }

    if (!fyParam && !req.headers.get("x-fy")) {
      return NextResponse.json(
        { success: false, error: "Missing financial year context" },
        { status: 400 }
      );
    }
  }

  // --- No token: redirect protected pages to login ---
  if (!token) {
    if (
      pathname.startsWith("/dashboard") ||
      pathname === "/onboarding" ||
      pathname === "/org-mapping"
    ) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  // --- Verify JWT ---
  let payload: { email: string; role: string } | null = null;
  try {
    payload = await verifyTokenEdge(token);
  } catch {
    // Invalid or expired token — clear cookies and redirect to login
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete("token");
    res.cookies.delete("role");
    res.cookies.delete("company");
    res.cookies.delete("onboardingCompleted");
    res.cookies.delete("orgMappingCompleted");
    return res;
  }

  const role = payload.role;

  // --- Onboarding flow (CLIENT role only) ---
  if (pathname === "/onboarding") {
    if (role !== "CLIENT") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (onboardingCompleted === "true") {
      if (orgMappingCompleted === "true") {
        return NextResponse.redirect(new URL("/dashboard/client", req.url));
      }
      return NextResponse.redirect(new URL("/org-mapping", req.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/org-mapping") {
    if (role !== "CLIENT") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (orgMappingCompleted === "true") {
      return NextResponse.redirect(new URL("/dashboard/client", req.url));
    }
    if (onboardingCompleted !== "true") {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }
    return NextResponse.next();
  }

  // --- Company selection check ---
  if (pathname.startsWith("/dashboard") && !company) {
    return NextResponse.redirect(new URL("/select-company", req.url));
  }

  // --- Role-based dashboard access ---
  if (pathname.startsWith("/dashboard/master") && role !== "MASTER") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (pathname.startsWith("/dashboard/client") && role !== "CLIENT") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (pathname.startsWith("/dashboard/employee") && role !== "EMPLOYEE") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (pathname.startsWith("/dashboard/consultant") && role !== "CONSULTANT") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding",
    "/org-mapping",
    "/api/ghg/:path*",
    "/api/launchpad-:path*",
    "/api/dashboard-:path*",
    "/api/dashboard/:path*",
    "/api/module-access:path*",
    "/api/smartflow/:path*",
    "/api/delegation:path*",
    "/api/delegation-data:path*",
    "/api/notifications:path*",
    "/api/employee-tasks:path*",
    "/api/invite:path*",
  ],
};
