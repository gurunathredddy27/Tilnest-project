"use client";

import type {
  ERMRiskEntry,
  ERMMatrixLikelihood,
  ERMMatrixSeverity,
} from "@/lib/ghg/scenario-analysis/types";
import {
  ERM_5x5_LIKELIHOOD_LABELS,
  ERM_5x5_SEVERITY_LABELS,
  ERM_HEAT_MAP_COLORS,
  ERM_BADGE_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";

type Props = {
  entries: ERMRiskEntry[];
  selectedRiskId: string | null;
  onSelectRisk: (riskId: string) => void;
};

export default function ERMMatrix({ entries, selectedRiskId, onSelectRisk }: Props) {
  const entryMap: Record<string, ERMRiskEntry[]> = {};
  entries.forEach((e) => {
    const key = `${e.matrixPosition.likelihood}-${e.matrixPosition.severity}`;
    if (!entryMap[key]) entryMap[key] = [];
    entryMap[key].push(e);
  });

  return (
    <div className="bg-white rounded-xl border p-5">
      <h3 className="text-sm font-semibold text-[#0f2f4a] mb-1">Climate Risk Heat Map</h3>
      <p className="text-xs text-gray-400 mb-4">5×5 ERM matrix — click a badge to edit risk metadata</p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[600px]">
          <thead>
            <tr>
              <th className="p-2 border border-gray-200 bg-gray-50 w-[120px]">
                <span className="text-[9px] text-gray-500 font-medium uppercase">Likelihood ↓ / Severity →</span>
              </th>
              {ERM_5x5_SEVERITY_LABELS.map((sev) => (
                <th key={sev.value} className="p-2 border border-gray-200 bg-gray-50 text-center">
                  <span className="text-[10px] font-medium text-gray-600">{sev.label}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ERM_5x5_LIKELIHOOD_LABELS.map((lik) => (
              <tr key={lik.value}>
                <td className="p-2 border border-gray-200 bg-gray-50">
                  <span className="text-[10px] font-medium text-gray-600">{lik.label}</span>
                </td>
                {ERM_5x5_SEVERITY_LABELS.map((sev) => {
                  const cellKey = `${lik.value}-${sev.value}`;
                  const cellEntries = entryMap[cellKey] || [];
                  const colorClass = ERM_HEAT_MAP_COLORS[`${lik.row}-${sev.col}`] || "bg-gray-50 border-gray-200";

                  return (
                    <td
                      key={sev.value}
                      className={`p-1.5 border border-gray-200 ${colorClass} min-h-[56px] align-top`}
                    >
                      <div className="flex flex-wrap gap-1 min-h-[36px]">
                        {cellEntries.map((entry) => {
                          const badge = ERM_BADGE_COLORS[entry.riskType] || ERM_BADGE_COLORS.TRANSITION;
                          const isSelected = entry.riskId === selectedRiskId;
                          return (
                            <button
                              key={entry.riskId}
                              onClick={() => onSelectRisk(entry.riskId)}
                              title={`${entry.riskName} (${entry.riskType})`}
                              className={`
                                w-6 h-6 rounded-full text-[9px] font-bold flex items-center justify-center
                                transition-all cursor-pointer flex-shrink-0
                                ${badge.bg} ${badge.text}
                                ${isSelected ? "ring-2 ring-[#0f2f4a] ring-offset-1 scale-110" : "hover:scale-110"}
                              `}
                            >
                              {cellEntries.indexOf(entry) + 1}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
        <span className="text-[9px] text-gray-500 font-medium uppercase">Legend:</span>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center">
            <span className="text-[7px] text-white font-bold">T</span>
          </div>
          <span className="text-[10px] text-gray-600">Transition Risk</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full bg-amber-600 flex items-center justify-center">
            <span className="text-[7px] text-white font-bold">P</span>
          </div>
          <span className="text-[10px] text-gray-600">Physical Risk</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full ring-2 ring-[#0f2f4a] ring-offset-1 bg-blue-600" />
          <span className="text-[10px] text-gray-600">Selected</span>
        </div>
      </div>
    </div>
  );
}
