"use client";

import { useEffect, useState } from "react";
import ModuleOverviewGrid from "./ModuleOverviewGrid";
import TeamRosterMatrix from "./TeamRosterMatrix";
import DelegationDrawer from "./DelegationDrawer";
import { ModuleItem, TeamMember } from "./delegationData";
import { useCompany } from "@/context/CompanyContext";

export default function TaskDelegationScreen() {
  const { company, financialYear } = useCompany();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<ModuleItem | TeamMember | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const openDrawer = (item: ModuleItem | TeamMember) => {
    setSelected(item);
    setDrawerOpen(true);
  };

  const loadDelegationData = async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `/api/delegation-data?company=${encodeURIComponent(
          company
        )}&fy=${financialYear}`
      );

      const data = await res.json();

      if (data.success) {
        setModules(data.modules);
        setTeamMembers(data.teamMembers);
      }
    } catch (error) {
      console.error("Failed to load delegation data", error);
    } finally {
      setLoading(false);
    }
  };

    useEffect(() => {
      loadDelegationData();
    }, [company, financialYear, refreshKey]);

  return (
    <main className="min-h-screen bg-[#f5f6f8] p-5">
      <div className="mb-5">
        <h1 className="text-[20px] font-semibold text-[#0f2f4a]">
          Team Delegation & Progress Hub
        </h1>

        <p className="text-[12px] text-gray-500 mt-1">
          Assign reporting modules, manage user access, and track team progress.
        </p>

        {loading && (
          <p className="text-[11px] text-gray-400 mt-1">
            Loading delegation data...
          </p>
        )}
      </div>

      <ModuleOverviewGrid modules={modules} onSelect={openDrawer} />

      <TeamRosterMatrix members={teamMembers} onSelect={openDrawer} />

      <DelegationDrawer
        open={drawerOpen}
        selected={selected}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => loadDelegationData()}
      />
    </main>
  );
}