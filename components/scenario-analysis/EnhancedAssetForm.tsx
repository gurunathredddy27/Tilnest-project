"use client";

import { useState } from "react";
import type { AssetExistingMitigation, AssetEnergyDependency } from "@/lib/ghg/scenario-analysis/types";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

type Props = {
  replacementValue?: number;
  dailyRevenueAtRisk?: number;
  businessInterruptionValue?: number;
  constructionYear?: number;
  buildingStandard?: string;
  equipmentElevation?: string;
  existingMitigations?: AssetExistingMitigation[];
  energySourceDependency?: AssetEnergyDependency;
  onChange: (fields: Record<string, unknown>) => void;
};

const BUILDING_STANDARDS: { value: string; label: string }[] = [
  { value: "POOR", label: "Poor (pre-2000, no upgrades)" },
  { value: "STANDARD", label: "Standard (compliant with current codes)" },
  { value: "SUPERIOR", label: "Superior (climate-adapted design)" },
];

const ENERGY_DEPENDENCIES: { value: AssetEnergyDependency; label: string }[] = [
  { value: "GRID_ELECTRICITY", label: "Grid electricity" },
  { value: "NATURAL_GAS", label: "Natural gas" },
  { value: "DIESEL", label: "Diesel / generator" },
  { value: "RENEWABLES", label: "Renewables (solar/wind)" },
  { value: "MIXED", label: "Mixed sources" },
];

const MITIGATION_OPTIONS: { value: AssetExistingMitigation; label: string }[] = [
  { value: "FLOOD_BARRIERS", label: "Flood barriers / levees" },
  { value: "ELEVATED_STRUCTURE", label: "Elevated structure / stilts" },
  { value: "BACKUP_POWER", label: "Backup power" },
  { value: "ON_SITE_DRAINAGE", label: "On-site drainage" },
  { value: "FIRE_BREAKS", label: "Fire breaks" },
  { value: "REINFORCED_ROOFING", label: "Reinforced roofing" },
  { value: "SEA_WALL", label: "Sea wall" },
  { value: "DESALINATION", label: "Desalination" },
  { value: "OTHER", label: "Other" },
];

export default function EnhancedAssetForm({
  replacementValue, dailyRevenueAtRisk, businessInterruptionValue,
  constructionYear, buildingStandard, equipmentElevation,
  existingMitigations = [], energySourceDependency,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);

  const set = (field: string, value: unknown) => onChange({ [field]: value });

  const toggleMitigation = (m: AssetExistingMitigation) => {
    const current = existingMitigations || [];
    const next = current.includes(m)
      ? current.filter((x) => x !== m)
      : [...current, m];
    set("existingMitigations", next);
  };

  return (
    <div className="border rounded-lg bg-white">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-[#0f2f4a] hover:bg-gray-50"
      >
        <span className="flex items-center gap-2">
          Financial & Vulnerability Details
          <Info size={13} className="text-gray-400" />
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Replacement Value (AUD)</label>
              <input
                type="number"
                value={replacementValue ?? ""}
                onChange={(e) => set("replacementValue", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 5000000"
                className="w-full border rounded-lg px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Daily Revenue at Risk (AUD/day)</label>
              <input
                type="number"
                value={dailyRevenueAtRisk ?? ""}
                onChange={(e) => set("dailyRevenueAtRisk", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 25000"
                className="w-full border rounded-lg px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Business Interruption Value (AUD)</label>
              <input
                type="number"
                value={businessInterruptionValue ?? ""}
                onChange={(e) => set("businessInterruptionValue", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 200000"
                className="w-full border rounded-lg px-3 py-2 text-sm text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Construction Year</label>
              <input
                type="number"
                value={constructionYear ?? ""}
                onChange={(e) => set("constructionYear", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 2005"
                className="w-full border rounded-lg px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Building Standard</label>
              <select
                value={buildingStandard || ""}
                onChange={(e) => set("buildingStandard", e.target.value || undefined)}
                className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white"
              >
                <option value="">Not specified</option>
                {BUILDING_STANDARDS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Equipment Elevation</label>
              <select
                value={equipmentElevation || ""}
                onChange={(e) => set("equipmentElevation", e.target.value || undefined)}
                className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white"
              >
                <option value="">Not specified</option>
                <option value="BASEMENT">Basement</option>
                <option value="GROUND">Ground level</option>
                <option value="ELEVATED">Elevated</option>
                <option value="ROOF">Rooftop</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-2 block">Existing Mitigations</label>
            <div className="flex flex-wrap gap-2">
              {MITIGATION_OPTIONS.map((m) => {
                const active = (existingMitigations || []).includes(m.value);
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => toggleMitigation(m.value)}
                    className={`text-xs rounded-full px-3 py-1.5 border transition-colors ${
                      active
                        ? "bg-[#007a5a]/10 border-[#007a5a] text-[#007a5a]"
                        : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Energy Source Dependency</label>
            <select
              value={energySourceDependency || ""}
              onChange={(e) => set("energySourceDependency", e.target.value || undefined)}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white"
            >
              <option value="">Not specified</option>
              {ENERGY_DEPENDENCIES.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}