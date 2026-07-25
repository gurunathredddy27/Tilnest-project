"use client";

import { useState } from "react";
import type {
  TimeHorizon, NGFSScenarioId, ScenarioAsset, HazardOverlayMode, HazardType,
} from "@/lib/ghg/scenario-analysis/types";
import TimeHorizonStep from "./TimeHorizonStep";
import ScenarioSelectStep from "./ScenarioSelectStep";
import AssetUploadStep from "./AssetUploadStep";
import ResilienceStep from "./ResilienceStep";
import HazardOverlayStep from "./HazardOverlayStep";

type Props = {
  company: string;
  financialYear: string;
  onComplete: () => void;
};

const STEPS = ["Time Horizon", "Scenarios", "Assets", "Resilience", "Hazard Overlay"];

export default function ScenarioSetupWizard({ company, financialYear, onComplete }: Props) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [timeHorizons, setTimeHorizons] = useState<TimeHorizon[]>([]);
  const [justification, setJustification] = useState("");
  const [selectedScenarios, setSelectedScenarios] = useState<NGFSScenarioId[]>([]);
  const [assets, setAssets] = useState<ScenarioAsset[]>([]);
  const [hazardOverlayMode, setHazardOverlayMode] = useState<HazardOverlayMode>("auto");
  const [selectedHazards, setSelectedHazards] = useState<HazardType[]>([]);

  const saveConfig = async () => {
    setSaving(true);
    try {
      await fetch("/api/scenario-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          financialYear,
          timeHorizons,
          justification,
          selectedScenarios,
          hazardOverlayMode,
          selectedHazards,
        }),
      });

      if (assets.length > 0) {
        await fetch("/api/scenario-analysis/assets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            assets: assets.map((a) => ({
              name: a.name,
              latitude: a.latitude,
              longitude: a.longitude,
              category: a.category,
              description: a.description,
              floodDefenses: a.resilience.floodDefenses,
              coolingCapacity: a.resilience.coolingCapacity,
              structuralRating: a.resilience.structuralRating,
              emergencyProtocol: a.resilience.emergencyProtocol,
              replacementValue: a.replacementValue,
              dailyRevenueAtRisk: a.dailyRevenueAtRisk,
              businessInterruptionValue: a.businessInterruptionValue,
              constructionYear: a.constructionYear,
              buildingStandard: a.buildingStandard,
              equipmentElevation: a.equipmentElevation,
              existingMitigations: a.existingMitigations,
              energySourceDependency: a.energySourceDependency,
            })),
          }),
        });
      }

      onComplete();
    } catch (err) {
      console.error("Failed to save scenario config", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                i < step
                  ? "bg-[#007a5a] text-white"
                  : i === step
                    ? "bg-[#007a5a] text-white ring-4 ring-[#007a5a]/20"
                    : "bg-gray-200 text-gray-500"
              }`}
            >
              {i < step ? "✓" : i + 1}
            </div>
            <span className={`text-xs font-medium ${i <= step ? "text-[#0f2f4a]" : "text-gray-400"}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 ${i < step ? "bg-[#007a5a]" : "bg-gray-200"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-2xl border p-6">
        {saving && (
          <div className="absolute inset-0 bg-white/80 rounded-2xl flex items-center justify-center z-50">
            <p className="text-sm text-gray-500">Saving configuration...</p>
          </div>
        )}

        {step === 0 && (
          <TimeHorizonStep
            value={timeHorizons}
            justification={justification}
            onChange={(h, j) => { setTimeHorizons(h); setJustification(j); }}
            onNext={() => setStep(1)}
          />
        )}

        {step === 1 && (
          <ScenarioSelectStep
            value={selectedScenarios}
            onChange={setSelectedScenarios}
            onNext={() => setStep(2)}
            onBack={() => setStep(0)}
          />
        )}

        {step === 2 && (
          <AssetUploadStep
            assets={assets}
            onAssetsChange={setAssets}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <ResilienceStep
            assets={assets}
            onAssetsChange={setAssets}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}

        {step === 4 && (
          <HazardOverlayStep
            mode={hazardOverlayMode}
            selectedHazards={selectedHazards}
            assets={assets}
            onChange={(m, h) => { setHazardOverlayMode(m); setSelectedHazards(h); }}
            onNext={saveConfig}
            onBack={() => setStep(3)}
          />
        )}
      </div>
    </div>
  );
}
