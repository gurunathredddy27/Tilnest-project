"use client";

import { useState } from "react";
import type { ScenarioAsset, ResilienceLevel } from "@/lib/ghg/scenario-analysis/types";
import { RESILIENCE_LABELS, computeVulnerabilityModifier } from "@/lib/ghg/scenario-analysis/constants";
import { Shield } from "lucide-react";

type Props = {
  assets: ScenarioAsset[];
  onAssetsChange: (assets: ScenarioAsset[]) => void;
  onNext: () => void;
  onBack: () => void;
};

const VULN_COLORS = {
  LOW: { bg: "bg-green-100", text: "text-green-700" },
  MEDIUM: { bg: "bg-amber-100", text: "text-amber-700" },
  HIGH: { bg: "bg-red-100", text: "text-red-700" },
};

const RESILIENCE_FIELDS: { key: keyof ScenarioAsset["resilience"]; label: string }[] = [
  { key: "floodDefenses", label: "Flood Defenses" },
  { key: "coolingCapacity", label: "Cooling Capacity" },
  { key: "structuralRating", label: "Structural Rating" },
  { key: "emergencyProtocol", label: "Emergency Protocol" },
];

export default function ResilienceStep({ assets, onAssetsChange, onNext, onBack }: Props) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  const updateResilience = (idx: number, field: keyof ScenarioAsset["resilience"], level: ResilienceLevel) => {
    const next = [...assets];
    const asset = { ...next[idx] };
    asset.resilience = { ...asset.resilience, [field]: level };
    asset.vulnerabilityModifier = computeVulnerabilityModifier(asset.resilience);
    next[idx] = asset;
    onAssetsChange(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#007a5a]/10 flex items-center justify-center">
          <Shield size={20} className="text-[#007a5a]" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Resilience Parameters</h3>
          <p className="text-xs text-gray-500">Configure asset resilience to determine Low/Medium/High vulnerability modifiers</p>
        </div>
      </div>

      <div className="bg-blue-50 rounded-lg px-4 py-3 text-xs text-blue-700">
        <strong>Vulnerability Logic:</strong> 3+ HIGH params = LOW vulnerability &middot; Any NONE or 2+ LOW = HIGH vulnerability &middot; Otherwise = MEDIUM
      </div>

      <div className="space-y-3">
        {assets.map((asset, idx) => {
          const isEditing = editingIdx === idx;
          const vulnColor = VULN_COLORS[asset.vulnerabilityModifier];

          return (
            <div key={idx} className="border rounded-xl overflow-hidden">
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setEditingIdx(isEditing ? null : idx)}
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[#0f2f4a]">{asset.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${vulnColor.bg} ${vulnColor.text}`}>
                    {asset.vulnerabilityModifier} Vulnerability
                  </span>
                </div>
                <span className="text-xs text-gray-400">{isEditing ? "▲" : "▼"}</span>
              </div>

              {isEditing && (
                <div className="px-4 pb-4 border-t bg-gray-50 space-y-3 pt-3">
                  {RESILIENCE_FIELDS.map((field) => (
                    <div key={field.key} className="flex items-center gap-3">
                      <span className="text-xs text-gray-600 w-32">{field.label}:</span>
                      <div className="flex gap-1">
                        {(["NONE", "LOW", "MEDIUM", "HIGH"] as ResilienceLevel[]).map((level) => (
                          <button
                            key={level}
                            onClick={() => updateResilience(idx, field.key, level)}
                            className={`px-3 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                              asset.resilience[field.key] === level
                                ? level === "HIGH"
                                  ? "bg-green-600 text-white"
                                  : level === "MEDIUM"
                                    ? "bg-amber-500 text-white"
                                    : level === "LOW"
                                      ? "bg-orange-500 text-white"
                                      : "bg-red-500 text-white"
                                : "bg-white border text-gray-600 hover:bg-gray-100"
                            }`}
                          >
                            {RESILIENCE_LABELS[level]}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="border rounded-lg px-6 py-2.5 text-sm text-gray-600 hover:bg-gray-50">
          Back
        </button>
        <button
          onClick={onNext}
          className="bg-[#007a5a] text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-[#00694d]"
        >
          Complete Setup
        </button>
      </div>
    </div>
  );
}
