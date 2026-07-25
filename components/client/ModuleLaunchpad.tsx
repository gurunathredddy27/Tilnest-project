"use client";

import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import ModuleCard from "./ModuleCard";


type ModuleItem = {
  title: string;
  status: string;
  progress: number;
  tooltip: string;
};



const fallbackModules: ModuleItem[] = [
  {
    title: "Materiality Assessment",
    status: "completed",
    progress: 100,
    tooltip: "Identify the ESG topics most relevant to the company and stakeholders.",
  },
  {
    title: "Full GHG Inventory Builder",
    status: "in-progress",
    progress: 68,
    tooltip: "Build Scope 1, Scope 2, and Scope 3 emissions inventory for the selected FY.",
  },
  {
    title: "Transition Planning",
    status: "not-started",
    progress: 0,
    tooltip: "Plan emission reduction pathways and track decarbonization actions.",
  },
  {
    title: "Scenario Analysis",
    status: "not-started",
    progress: 0,
    tooltip: "Model future emissions and climate scenarios after baseline data is available.",
  },
  {
    title: "Report Generator",
    status: "locked",
    progress: 0,
    tooltip: "Locked until key assessment and GHG inventory sections are completed.",
  },
];

export default function ModuleLaunchpad() {
  const { company, financialYear } = useCompany();

  const [modules, setModules] = useState<ModuleItem[]>(fallbackModules);
  const [loading, setLoading] = useState(false);
  const [tenantStatus, setTenantStatus] = useState<string | null>(null);


  const [flags, setFlags] = useState<any>(null);

  const moduleFlagMap: Record<string, string> = {
    "Full GHG Inventory Builder": "ghgInventory",
    "Transition Planning": "transitionPlanning",
    "Scenario Analysis": "scenarioAnalysis",
    "Report Generator": "reportGenerator",
    "Materiality Assessment": "complianceReporting",
  };

useEffect(() => {
  const loadFlags = async () => {
    const res = await fetch(`/api/master/feature-flags?tenantId=${company}`);
    const data = await res.json();

    if (data.success) {
      setFlags(data.flags);
    }
  };

  loadFlags();
}, [company]);

  

  useEffect(() => {
    const loadProgress = async () => {
      try {
        setLoading(true);

        const res = await fetch(
          `/api/launchpad-progress?company=${encodeURIComponent(
            company
          )}&fy=${financialYear}`
        );

        const data = await res.json();

        if (data.success) {
          const modulesWithTooltips = data.modules.map((item: any) => {
            const fallback = fallbackModules.find(
              (module) => module.title === item.title
            );

            return {
              ...item,
              tooltip: fallback?.tooltip || "Module progress for the selected company and FY.",
            };
          });

          setModules(modulesWithTooltips);
        }
      } catch (error) {
        console.error("Failed to load launchpad progress", error);
        setModules(fallbackModules);
      } finally {
        setLoading(false);
      }
    };

    loadProgress();
  }, [company, financialYear]);

    useEffect(() => {
      const loadTenantStatus = async () => {
        const res = await fetch(`/api/master/tenants/by-id?tenantId=${company}`);
        const data = await res.json();

        if (data.success && data.tenant) {
          setTenantStatus(data.tenant.status);
        }
      };

      loadTenantStatus();
    }, [company]);


// console.log("FLAGS", flags);
  return (
    <section className="bg-white border border-[#007a5a] rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold text-lg text-[#0f2f4a]">
          Strategy Module Launchpad
        </h2>

        {loading && (
          <span className="text-xs text-gray-400">
            Updating progress...
          </span>
        )}
      </div>
      {tenantStatus === "Suspended" && (
        <div className="mb-4 border border-red-200 bg-red-50 text-red-700 rounded-md px-4 py-3 text-sm">
          This tenant account is suspended. All modules are locked.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {modules.map((module) => {
          const flagKey = moduleFlagMap[module.title];
          const isSuspended = tenantStatus === "Suspended";

          const isDisabled =
            isSuspended || (flags && flagKey && flags[flagKey] === false);

          return (
            <ModuleCard
              key={module.title}
              title={module.title}
              status={isDisabled ? "locked" : module.status}
              progress={module.progress}
              tooltip={
                isSuspended
                  ? "This tenant account is suspended by Master Admin"
                  : isDisabled
                  ? "Disabled by Master Admin"
                  : module.tooltip
              }
            />
          );
        })}
      </div>
    </section>
);
}