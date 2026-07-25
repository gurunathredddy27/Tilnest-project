"use client";

import { useEffect, useState } from "react";
import TopNavbar from "@/components/auth/dashboard/TopNavbar";
import ModuleLaunchpad from "@/components/client/ModuleLaunchpad";
import OperationsDashboard from "@/components/client/OperationsDashboard";
import { useRouter } from "next/navigation";

export default function ClientDashboard() {

  const [impersonatedTenant, setImpersonatedTenant] =
    useState<string | null>(null);

    useEffect(() => {
      const tenant =
        localStorage.getItem("impersonatedTenant");

      setImpersonatedTenant(tenant);
    }, []);
    // const router = useRouter();

  return (
    <main className="min-h-screen bg-white">
      {impersonatedTenant && (
        <div className="bg-yellow-100 border border-yellow-500 rounded-md p-3 mb-4 flex items-center justify-between">
          <div>
            <p className="font-semibold text-[#0F2F4A]">
              Consultant Impersonation Active
            </p>

            <p className="text-sm text-[#0F2F4A]">
              Viewing: {impersonatedTenant}
            </p>
          </div>

          <button
            onClick={() => {
              const mode = localStorage.getItem("impersonationMode");
              localStorage.removeItem("impersonatedTenant");
              localStorage.removeItem("impersonationMode");
              window.location.href = mode === "true" ? "/dashboard/master" : "/dashboard/consultant";
            }}
            className="px-3 py-1 border border-[#0F2F4A] rounded-md text-sm text-[#0F2F4A] bg-white"
          >
            Exit Impersonation
        </button>
      </div>
      )}

      <TopNavbar role="CLIENT" />

      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0f2f4a]">
            Client Dashboard
          </h1>
          

          <p className="text-sm text-gray-500">
            Monitor sustainability performance and progress.
          </p>
        </div>
        
        <ModuleLaunchpad />
        <OperationsDashboard />
        
      </div>

    </main>
  );
}