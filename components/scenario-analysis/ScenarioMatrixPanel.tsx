"use client";

import type { ScenarioMatrixEntry } from "@/lib/ghg/scenario-analysis/types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import { useScenarioMatrix } from "@/lib/ghg/scenario-analysis/useLciData";
import { AlertTriangle, ShieldCheck, ShieldAlert, ShieldOff } from "lucide-react";

type Props = {
  selectedScenarios: string[];
};

const RISK_LEVEL_UI: Record<string, { label: string; color: string; icon: typeof ShieldCheck }> = {
  LOW: { label: "Low", color: "text-green-600 bg-green-50", icon: ShieldCheck },
  MEDIUM: { label: "Medium", color: "text-amber-600 bg-amber-50", icon: ShieldAlert },
  HIGH: { label: "High", color: "text-orange-600 bg-orange-50", icon: ShieldAlert },
  VERY_HIGH: { label: "Very High", color: "text-red-600 bg-red-50", icon: ShieldOff },
};

export default function ScenarioMatrixPanel({ selectedScenarios }: Props) {
  const { data: EXEC_SUMMARY_SCENARIO_MATRIX } = useScenarioMatrix();
  const matrixData = EXEC_SUMMARY_SCENARIO_MATRIX.filter((m) =>
    selectedScenarios.includes(m.scenarioId)
  );

  if (matrixData.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-8 text-center">
        <AlertTriangle size={32} className="mx-auto text-gray-300 mb-3" />
        <p className="text-sm font-medium text-gray-500">No scenarios selected</p>
        <p className="text-xs text-gray-400 mt-1">Select scenarios in the Hazard Map configuration to view the matrix</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border p-5">
      <h3 className="text-sm font-semibold text-[#0f2f4a] mb-1">Scenario Matrix</h3>
      <p className="text-xs text-gray-400 mb-4">Modeled climate futures and their macro-economic impacts</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {matrixData.map((entry) => {
          const scenario = NGFS_SCENARIOS.find((s) => s.id === entry.scenarioId);
          if (!scenario) return null;
          const trans = RISK_LEVEL_UI[entry.transitionRiskLevel];
          const phys = RISK_LEVEL_UI[entry.physicalRiskLevel];
          const TransIcon = trans.icon;
          const PhysIcon = phys.icon;

          return (
            <div
              key={entry.scenarioId}
              className="rounded-xl border-2 p-4 transition-all hover:shadow-md"
              style={{ borderColor: scenario.color + "40" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: scenario.color }}
                />
                <div>
                  <p className="text-sm font-semibold text-[#0f2f4a]">{scenario.label}</p>
                  <p className="text-[10px] text-gray-500">{scenario.warmingPath}</p>
                </div>
              </div>

              <p className="text-[11px] text-gray-600 leading-relaxed mb-3">{entry.macroImpact}</p>

              <div className="flex gap-2">
                <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${trans.color}`}>
                  <TransIcon size={12} />
                  <span className="text-[10px] font-medium">Transition: {trans.label}</span>
                </div>
                <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${phys.color}`}>
                  <PhysIcon size={12} />
                  <span className="text-[10px] font-medium">Physical: {phys.label}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
