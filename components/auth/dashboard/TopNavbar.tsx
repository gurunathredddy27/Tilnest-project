"use client";

import CompanySwitcher from "./CompanySwitcher";
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  role?: "MASTER" | "CONSULTANT" | "CLIENT";
};

export default function TopNavbar({ role = "CLIENT" }: Props) {
  const pathname = usePathname();

  const isOrgMappingPage =
    pathname === "/dashboard/master/org-mapping" ||
    pathname === "/dashboard/consultant/org-mapping" ||
    pathname === "/dashboard/client/org-mapping";

  const basePath =
    role === "MASTER"
      ? "/dashboard/master"
      : role === "CONSULTANT"
      ? "/dashboard/consultant"
      : "/dashboard/client";

  return (
    <header className="w-full bg-[#1f2937] text-white">
      <div className="flex items-center h-[48px] px-4 gap-3 border-b border-white/10">
        <div className="text-[15px] font-medium text-white/80">
          Tilnest Prototypes:
        </div>

        {role === "MASTER" && (
          <Link
            href="/dashboard/master"
            className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
              pathname === "/dashboard/master"
                ? "bg-[#00b36b]"
                : "bg-[#374151]"
            }`}
          >
            Master Dashboard
            <p className="text-[10px] text-white/70">
              Tenants & platform
            </p>
          </Link>
        )}

        {role === "CONSULTANT" && (
          <Link
            href="/dashboard/consultant"
            className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
              pathname === "/dashboard/consultant"
                ? "bg-[#00b36b]"
                : "bg-[#374151]"
            }`}
          >
            Consultant Dashboard
            <p className="text-[10px] text-white/70">
              Clients & approvals
            </p>
          </Link>
        )}

        {role === "CLIENT" && (
          <Link
            href="/dashboard/client"
            className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
              pathname === "/dashboard/client"
                ? "bg-[#00b36b]"
                : "bg-[#374151]"
            }`}
          >
            Client Dashboard
            <p className="text-[10px] text-white/70">
              Overview & insights
            </p>
          </Link>
        )}

        <Link
          href={`${basePath}/operations`}
          className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
            pathname === `${basePath}/operations`
              ? "bg-[#00b36b]"
              : "bg-[#374151]"
          }`}
        >
          Operations Hub
          <p className="text-[10px] text-white/70">
            Daily pulse & health checks
          </p>
        </Link>

        <Link
          href={`${basePath}/org-mapping`}
          className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
            pathname === `${basePath}/org-mapping`
              ? "bg-[#00b36b]"
              : "bg-[#374151]"
          }`}
        >
          Org Mapping
          <p className="text-[10px] text-white/70">
            Boundary setup
          </p>
        </Link>

        <Link
          href={`${basePath}/task-delegation`}
          className={`px-1 py-0.5 text-[13px] rounded-sm text-center ${
            pathname === `${basePath}/task-delegation`
              ? "bg-[#00b36b]"
              : "bg-[#374151]"
          }`}
        >
          Task Delegation
          <p className="text-[8px] text-white/70">
            Team progress
          </p>
        </Link>

        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center bg-white/10 px-3 py-1.5 rounded-md w-[220px]">
            <Search size={14} className="text-white/60" />
            <input
              type="text"
              placeholder="Search..."
              className="bg-transparent outline-none ml-2 text-xs w-full placeholder:text-white/50"
            />
          </div>
        </div>
      </div>

      {!isOrgMappingPage && (
        <div className="bg-white text-black h-[52px] flex items-center px-4 border-b">
          <h2 className="text-[#00b36b] font-semibold text-[18px]">
            Tilnest
          </h2>

          {role && (
            <div className="ml-4">
              <CompanySwitcher />
            </div>
          )}

          <button className="ml-auto bg-[#9333ea] px-4 py-2 rounded-sm text-[11px] text-white font-medium">
            AI Assistant
          </button>
        </div>
      )}
    </header>
  );
}