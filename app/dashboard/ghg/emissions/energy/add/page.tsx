"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GHGAppShell from "@/components/ghg/layout/GHGAppShell";
import EnergyGateway from "@/components/ghg/energy/EnergyGateway";
import { useCompany } from "@/context/CompanyContext";

export default function Page() {
  const router = useRouter();
  const { company, financialYear } = useCompany();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: any) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company, fy: financialYear });
      const res = await fetch(`/api/ghg/energy/submit?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        json.success = false;
      }
      return json;
    } finally {
      setLoading(false);
    }
  };

  return (
    <GHGAppShell>
      <div className="h-[calc(100vh-58px)] overflow-hidden flex flex-col min-h-0">
        <EnergyGateway onClose={() => router.back()} onSubmit={handleSubmit} loading={loading} />
      </div>
    </GHGAppShell>
  );
}