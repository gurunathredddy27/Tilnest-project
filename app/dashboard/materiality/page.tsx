"use client";

import { useRouter } from "next/navigation";
import { Plus, LayoutDashboard } from "lucide-react";
import MaterialityDashboard from "@/components/materiality/MaterialityDashboard";

export default function MaterialityPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between pl-[15%] pr-[15%]">
          {/* Left — Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0B8F72] flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 17 3.5s1.5 2 2.5 3.5A10 10 0 0 1 11 20Z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20v-7.5" />
              </svg>
            </div>
            <h1 className="text-base font-semibold text-[#0F2F4A]">
              Materiality Assessment
            </h1>
          </div>

          {/* Right — Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard/client")}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <LayoutDashboard size={16} />
              Dashboard
            </button>
            <button
              onClick={() => router.push("/dashboard/materiality/assess")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B8F72] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B8F72]/90 transition-colors"
            >
              <Plus size={16} />
              New Assessment
            </button>
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <MaterialityDashboard />
    </div>
  );
}
