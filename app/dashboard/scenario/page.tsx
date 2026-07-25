"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import CompanySwitcher from "@/components/auth/dashboard/CompanySwitcher";
import type { ScenarioConfig, ScenarioAsset } from "@/lib/ghg/scenario-analysis/types";
import ScenarioSetupWizard from "@/components/scenario-analysis/ScenarioSetupWizard";
import ScenarioDashboard from "@/components/scenario-analysis/ScenarioDashboard";
import { Truck, LayoutDashboard } from "lucide-react";

export default function ScenarioPage() {
  const router = useRouter();
  const { company, financialYear } = useCompany();
  const [config, setConfig] = useState<ScenarioConfig | null>(null);
  const [assets, setAssets] = useState<ScenarioAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [configRes, assetsRes] = await Promise.all([
        fetch(`/api/scenario-analysis?company=${encodeURIComponent(company)}&financialYear=${financialYear}`),
        fetch(`/api/scenario-analysis/assets?company=${encodeURIComponent(company)}&financialYear=${financialYear}`),
      ]);
      const configData = await configRes.json();
      const assetsData = await assetsRes.json();
      setConfig(configData.config || null);
      setAssets(assetsData.assets || []);
    } catch (err) {
      console.error("Failed to load scenario data", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear]);

  useEffect(() => {
    if (company) fetchData();
  }, [company, fetchData]);

  const needsSetup = !config || showWizard;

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
        {loading ? (
          <div className="text-center py-12 text-sm text-gray-400">Loading scenario data...</div>
        ) : needsSetup ? (
          <ScenarioSetupWizard
            company={company}
            financialYear={financialYear}
            onComplete={() => { setShowWizard(false); fetchData(); }}
          />
        ) : (
          <ScenarioDashboard
            config={config!}
            assets={assets}
            company={company}
            financialYear={financialYear}
            onReconfigure={() => setShowWizard(true)}
            onAssetsChange={setAssets}
          />
        )}
      </div>
    </div>
  );
}
