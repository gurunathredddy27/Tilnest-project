"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import ToggleRow from "./ToggleRow";
import { Tenant } from "./masterTypes";

type FeatureFlags = {
  tenantId: string;
  dataCollectionHub: boolean;
  smartflowForms: boolean;
  ghgInventory: boolean;
  scenarioAnalysis: boolean;
  netZeroPlanner: boolean;
  complianceReporting: boolean;
  auditDefenceCenter: boolean;
  reportGenerator: boolean;
  agentIndependentMode: boolean;
  allowExternalData: boolean;
  internalDataOnly: boolean;
  fallbackToBaseModel: boolean;
  enableAutonomousActions: boolean;
};

const defaultFlags = (tenantId: string): FeatureFlags => ({
  tenantId,
  dataCollectionHub: true,
  smartflowForms: true,
  ghgInventory: true,
  scenarioAnalysis: false,
  netZeroPlanner: true,
  complianceReporting: true,
  auditDefenceCenter: true,
  reportGenerator: true,
  agentIndependentMode: true,
  allowExternalData: false,
  internalDataOnly: true,
  fallbackToBaseModel: true,
  enableAutonomousActions: false,
});

export default function TenantConfigDrawer({
  tenant,
  onClose,
}: {
  tenant: Tenant;
  onClose: () => void;
}) {
  const [flags, setFlags] = useState<FeatureFlags>(defaultFlags(tenant.id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadFlags = async () => {
      const res = await fetch(`/api/master/feature-flags?tenantId=${tenant.id}`);
      const data = await res.json();

      console.log("FEATURE FLAGS RESPONSE:", data);


      if (data.success && data.flags) {
        const { _id, createdAt, updatedAt, ...cleanFlags } = data.flags;

        setFlags({
        ...defaultFlags(tenant.id),
        ...cleanFlags,
        });
      }
    };

    loadFlags();
  }, [tenant.id]);

  const updateFlag = (key: keyof FeatureFlags) => {
    setFlags((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const saveFlags = async () => {
  setSaving(true);

  const res = await fetch("/api/master/feature-flags", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
        ...flags,
        tenantId: tenant.id,
        }),
  });

  const data = await res.json();

  if (data.success) {
    await fetch("/api/master/audit-logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "Updated Feature Flags",
        type: "Feature Flag",
        tenantId: tenant.id,
        tenantName: tenant.organization,
      }),
    });

    alert("Configuration saved");
    onClose();
  } else {
    alert("Failed to save configuration");
  }

  setSaving(false);
};


  const modules = [
    ["Data Collection Hub", "dataCollectionHub"],
    ["Smartflow Forms", "smartflowForms"],
    ["GHG Inventory", "ghgInventory"],
    ["Scenario Analysis", "scenarioAnalysis"],
    ["Net Zero Planner", "netZeroPlanner"],
    ["Compliance Reporting", "complianceReporting"],
    ["Audit Defence Center", "auditDefenceCenter"],
    ["Report Generator", "reportGenerator"],
  ] as const;

  const aiControls = [
    ["Agent Independent Mode", "agentIndependentMode"],
    ["Allow External Data", "allowExternalData"],
    ["Internal Data Only", "internalDataOnly"],
    ["Fallback to Base Model", "fallbackToBaseModel"],
    ["Enable Autonomous Actions", "enableAutonomousActions"],
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/20"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="h-full w-[520px] bg-white border-l border-[#D9E5E1] shadow-xl overflow-y-auto"
      >
        <div className="flex items-start justify-between p-5 border-b border-[#D9E5E1]">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2F4A]">
              Tenant Configuration
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {tenant.id} | {tenant.organization}
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-[#0F2F4A] hover:bg-[#F5FAF8] p-1 rounded"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <section className="border border-[#D9E5E1] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#0F2F4A] mb-3">
              Tenant Details
            </h3>

            <div className="space-y-2 text-sm">
              <p className="text-[#0F2F4A]">
                <span className="text-gray-500">Consultant:</span>{" "}
                {tenant.consultant}
              </p>
              <p className="text-[#0F2F4A]">
                <span className="text-gray-500">Licenses:</span>{" "}
                {tenant.licenses.current} / {tenant.licenses.allowed}
              </p>
              <p className="text-[#0F2F4A]">
                <span className="text-gray-500">Status:</span> {tenant.status}
              </p>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-[#0F2F4A] mb-3">
              Core Pipeline & Module Access
            </h3>

            <div className="space-y-3">
              {modules.map(([label, key]) => (
                <ToggleRow
                  key={key}
                  label={label}
                  enabled={flags[key]}
                  onToggle={() => updateFlag(key)}
                />
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-[#0F2F4A] mb-3">
              AI Agent Architecture & Overrides
            </h3>

            <div className="space-y-3">
              {aiControls.map(([label, key]) => (
                <ToggleRow
                  key={key}
                  label={label}
                  enabled={flags[key]}
                  onToggle={() => updateFlag(key)}
                />
              ))}
            </div>
          </section>

          <button
            onClick={saveFlags}
            disabled={saving}
            className="w-full bg-[#007A5A] text-white rounded-md py-2 text-sm font-medium hover:opacity-90 disabled:bg-gray-300"
          >
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      </aside>
    </div>
  );
}