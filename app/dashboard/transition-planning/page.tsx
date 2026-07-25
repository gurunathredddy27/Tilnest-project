"use client";

import { useRouter } from "next/navigation";
import CompanySwitcher from "@/components/auth/dashboard/CompanySwitcher";
import TransitionPlanningDashboard from "@/components/ghg/transition-planning/TransitionPlanningDashboard";
import { Truck, LayoutDashboard } from "lucide-react";

export default function TransitionPlanningPage() {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-[#f5f6f8] flex flex-col">
      <header className="bg-white h-[52px] flex items-center px-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#009879] text-white flex items-center justify-center">
            <Truck size={15} />
          </div>
          <span className="font-bold text-[15px] text-[#111827]">tilnest</span>
        </div>

        <div className="ml-6">
          <CompanySwitcher />
        </div>

        <button
          onClick={() => router.push("/dashboard/client")}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors ml-auto mr-3"
        >
          <LayoutDashboard size={16} />
          Dashboard
        </button>

        <button className="bg-[#9333ea] px-4 py-2 rounded-sm text-[11px] text-white font-medium">
          AI Assistant
        </button>
      </header>

      <div className="flex-1 px-6 pb-6">
        <TransitionPlanningDashboard />
      </div>
    </div>
  );
}
