"use client";

import type { HazardOverlayMode, HazardType, ScenarioAsset } from "@/lib/ghg/scenario-analysis/types";
import { useHazardTypes } from "@/lib/ghg/scenario-analysis/useLciData";
import { Shield, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { useState } from "react";

type Props = {
  mode: HazardOverlayMode;
  selectedHazards: HazardType[];
  assets?: ScenarioAsset[];
  onChange: (mode: HazardOverlayMode, hazards: HazardType[]) => void;
  onNext: () => void;
  onBack: () => void;
};

export default function HazardOverlayStep({ mode, selectedHazards, assets, onChange, onNext, onBack }: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const [expanded, setExpanded] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectedHazards, setDetectedHazards] = useState<HazardType[]>([]);

  const handleModeChange = async (newMode: HazardOverlayMode) => {
    if (newMode === "auto" && assets && assets.length > 0) {
      setDetecting(true);
      try {
        const res = await fetch("/api/scenario-analysis/auto-detect-hazards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assets: assets.map((a) => ({ latitude: a.latitude, longitude: a.longitude })),
          }),
        });
        const data = await res.json();
        const detected: HazardType[] = data.hazards || [];
        setDetectedHazards(detected);
        onChange(newMode, detected);
      } catch {
        onChange(newMode, []);
      } finally {
        setDetecting(false);
      }
    } else {
      onChange(newMode, newMode === "auto" ? [] : selectedHazards);
    }
  };

  const toggleHazard = (id: HazardType) => {
    if (selectedHazards.includes(id)) {
      onChange(mode, selectedHazards.filter((h) => h !== id));
    } else {
      onChange(mode, [...selectedHazards, id]);
    }
  };

  const canProceed = mode === "auto" || selectedHazards.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield size={20} className="text-[#007a5a]" />
        <h2 className="text-lg font-semibold text-[#0f2f4a]">Hazard Overlay Configuration</h2>
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Choose how physical climate hazards are overlaid on your mapped assets. You can let the backend
        auto-detect relevant hazards based on asset locations, or manually select specific hazard layers.
      </p>

      {/* Auto / Manual toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => handleModeChange("auto")}
          className={`rounded-xl border-2 p-5 text-left transition-all ${
            mode === "auto"
              ? "border-[#007a5a] bg-[#007a5a]/5 shadow-sm"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                mode === "auto" ? "border-[#007a5a]" : "border-gray-300"
              }`}
            >
              {mode === "auto" && <div className="w-2.5 h-2.5 rounded-full bg-[#007a5a]" />}
            </div>
            <span className="font-semibold text-sm text-[#0f2f4a]">Auto-detect from location</span>
          </div>
          <p className="text-xs text-gray-500 pl-7">
            {detecting ? (
              <span className="flex items-center gap-1.5 text-amber-600">
                <Loader2 size={12} className="animate-spin" />
                Analysing asset locations against hazard zones...
              </span>
            ) : mode === "auto" && detectedHazards.length > 0 ? (
              <span className="text-[#007a5a]">
                {detectedHazards.length} hazard layer{detectedHazards.length !== 1 ? "s" : ""} detected.
              </span>
            ) : (
              "The system analyses asset geolocation against hazard zones and automatically overlays relevant perils."
            )}
          </p>
        </button>

        <button
          onClick={() => handleModeChange("manual")}
          className={`rounded-xl border-2 p-5 text-left transition-all ${
            mode === "manual"
              ? "border-[#007a5a] bg-[#007a5a]/5 shadow-sm"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                mode === "manual" ? "border-[#007a5a]" : "border-gray-300"
              }`}
            >
              {mode === "manual" && <div className="w-2.5 h-2.5 rounded-full bg-[#007a5a]" />}
            </div>
            <span className="font-semibold text-sm text-[#0f2f4a]">Manual selection</span>
          </div>
          <p className="text-xs text-gray-500 pl-7">
            Select specific hazard layers to overlay on the map. Useful for focused scenario analysis.
          </p>
        </button>
      </div>

      {/* Manual hazard layer picker */}
      {mode === "manual" && (
        <div className="bg-gray-50 rounded-xl border p-5 space-y-3">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full"
          >
            <span className="text-sm font-semibold text-[#0f2f4a]">
              Select Hazard Layers ({selectedHazards.length}/{HAZARD_TYPES.length})
            </span>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {HAZARD_TYPES.map((hazard) => {
              const isSelected = selectedHazards.includes(hazard.id);
              return (
                <button
                  key={hazard.id}
                  onClick={() => toggleHazard(hazard.id)}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                    isSelected
                      ? "border-[#007a5a] bg-white shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center ${
                      isSelected ? "bg-[#007a5a] border-[#007a5a]" : "border-gray-300"
                    }`}
                  >
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-[#0f2f4a]">{hazard.label}</span>
                    <p className="text-[10px] text-gray-400 mt-0.5">{hazard.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === "manual" && selectedHazards.length === 0 && (
        <p className="text-xs text-amber-600">Please select at least one hazard layer.</p>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-4 border-t">
        <button onClick={onBack} className="px-4 py-2 text-sm text-gray-500 hover:text-[#0f2f4a]">
          Back
        </button>
        <button
          onClick={canProceed ? onNext : undefined}
          disabled={!canProceed}
          className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors ${
            canProceed ? "bg-[#007a5a] hover:bg-[#00634d]" : "bg-gray-300 cursor-not-allowed"
          }`}
        >
          Save & Complete
        </button>
      </div>
    </div>
  );
}
