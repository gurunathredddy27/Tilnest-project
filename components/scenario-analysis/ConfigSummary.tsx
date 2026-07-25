"use client";

import type { ScenarioConfig } from "@/lib/ghg/scenario-analysis/types";
import { NGFS_SCENARIOS, ASSET_CATEGORY_LABELS, ASSET_CATEGORY_COLORS } from "@/lib/ghg/scenario-analysis/constants";
import { useHazardTypes } from "@/lib/ghg/scenario-analysis/useLciData";
import { Settings, MapPin, Globe, Shield } from "lucide-react";

type Props = {
  config: ScenarioConfig;
  assetCount: number;
  onReconfigure: () => void;
};

export default function ConfigSummary({ config, assetCount, onReconfigure }: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const selectedDefs = NGFS_SCENARIOS.filter((s) => config.selectedScenarios.includes(s.id));

  return (
    <div className="bg-white rounded-xl border p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#0f2f4a]">Configuration Summary</h3>
        <button
          onClick={onReconfigure}
          className="text-xs text-[#007a5a] hover:underline font-medium flex items-center gap-1"
        >
          <Settings size={12} /> Reconfigure
        </button>
      </div>

      {/* Time Horizons */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-xs font-medium text-gray-500">Time Horizons</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {config.timeHorizons.map((h, i) => (
            <span key={i} className="bg-gray-100 text-gray-700 rounded-lg px-2.5 py-1 text-xs">
              {h.label}: {h.minYears}&ndash;{h.maxYears}yr
            </span>
          ))}
        </div>
        {config.justification && (
          <p className="text-[10px] text-gray-400 mt-1 italic">&ldquo;{config.justification}&rdquo;</p>
        )}
      </div>

      {/* Scenarios */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Globe size={12} className="text-gray-400" />
          <span className="text-xs font-medium text-gray-500">Selected Scenarios</span>
        </div>
        <div className="space-y-1.5">
          {selectedDefs.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="text-xs text-[#0f2f4a]">{s.label}</span>
              <span className="text-[10px] text-gray-400">{s.warmingPath}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Assets */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <MapPin size={12} className="text-gray-400" />
          <span className="text-xs font-medium text-gray-500">Assets</span>
        </div>
        <p className="text-2xl font-bold text-[#0f2f4a]">{assetCount}</p>
        <p className="text-[10px] text-gray-400">physical locations mapped</p>
      </div>

      {/* Hazard Overlay */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Shield size={12} className="text-gray-400" />
          <span className="text-xs font-medium text-gray-500">Hazard Overlay</span>
        </div>
        <span className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
          config.hazardOverlayMode === "auto"
            ? "bg-blue-100 text-blue-700"
            : "bg-amber-100 text-amber-700"
        }`}>
          {config.hazardOverlayMode === "auto" ? "Auto-detect" : "Manual"}
        </span>
        {config.selectedHazards && config.selectedHazards.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {config.selectedHazards.map((hId) => {
              const def = HAZARD_TYPES.find((h) => h.id === hId);
              return (
                <span
                  key={hId}
                  className="text-[10px] bg-gray-100 text-gray-600 rounded px-1.5 py-0.5"
                >
                  {def?.label || hId}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
