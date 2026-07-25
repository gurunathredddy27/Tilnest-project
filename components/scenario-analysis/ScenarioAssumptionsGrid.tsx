"use client";

import { useState, useCallback } from "react";
import type { ScenarioAssumption, NGFSScenarioId, AssumptionVariable } from "@/lib/ghg/scenario-analysis/types";
import { NGFS_SCENARIOS, ASSUMPTION_VARIABLE_LABELS } from "@/lib/ghg/scenario-analysis/constants";
import { useDefaultAssumptions } from "@/lib/ghg/scenario-analysis/useLciData";
import { Save, Edit3, BookOpen } from "lucide-react";

type Props = {
  selectedScenarios: NGFSScenarioId[];
  assumptions: ScenarioAssumption[];
  onAssumptionsChange: (assumptions: ScenarioAssumption[]) => void;
};

export default function ScenarioAssumptionsGrid({ selectedScenarios, assumptions, onAssumptionsChange }: Props) {
  const { data: EXEC_SUMMARY_DEFAULT_ASSUMPTIONS } = useDefaultAssumptions();
  const [editingCell, setEditingCell] = useState<{ variable: AssumptionVariable; scenarioId: NGFSScenarioId } | null>(null);
  const [editValue, setEditValue] = useState("");

  const activeScenarios = NGFS_SCENARIOS.filter((s) => selectedScenarios.includes(s.id));
  const displayAssumptions = assumptions.length > 0 ? assumptions : EXEC_SUMMARY_DEFAULT_ASSUMPTIONS;

  const startEdit = (variable: AssumptionVariable, scenarioId: NGFSScenarioId, currentValue: string) => {
    setEditingCell({ variable, scenarioId });
    setEditValue(currentValue);
  };

  const commitEdit = useCallback(() => {
    if (!editingCell) return;
    const next = displayAssumptions.map((a) => {
      if (a.variable !== editingCell.variable) return a;
      return {
        ...a,
        values: { ...a.values, [editingCell.scenarioId]: editValue },
      };
    });
    onAssumptionsChange(next);
    setEditingCell(null);
  }, [editingCell, editValue, displayAssumptions, onAssumptionsChange]);

  const cancelEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a] flex items-center gap-2">
            <BookOpen size={14} /> Scenario Assumptions Grid
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">Underlying methodology and framework references for each variable</p>
        </div>
        <span className="text-[10px] text-gray-400">Click any cell to edit</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase border-b w-[160px]">Variable</th>
              {activeScenarios.map((s) => (
                <th key={s.id} className="p-3 text-center text-[10px] font-medium uppercase border-b" style={{ color: s.color }}>
                  <div>{s.shortLabel}</div>
                </th>
              ))}
              <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase border-b min-w-[200px]">Framework Reference</th>
            </tr>
          </thead>
          <tbody>
            {displayAssumptions.map((row) => (
              <tr key={row.variable} className="border-t hover:bg-gray-50/50">
                <td className="p-3">
                  <p className="text-[11px] font-medium text-[#0f2f4a]">{row.label}</p>
                  <p className="text-[9px] text-gray-400">{row.unit}</p>
                </td>
                {activeScenarios.map((s) => {
                  const isEditing =
                    editingCell?.variable === row.variable && editingCell?.scenarioId === s.id;
                  const cellValue = row.values[s.id] || "—";

                  return (
                    <td key={s.id} className="p-2 text-center border-l border-gray-100">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitEdit();
                              if (e.key === "Escape") cancelEdit();
                            }}
                            onBlur={commitEdit}
                            autoFocus
                            className="w-full border rounded px-2 py-1 text-[10px] text-center text-black focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30"
                          />
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(row.variable, s.id, cellValue)}
                          className="text-[11px] text-[#0f2f4a] hover:text-[#007a5a] hover:bg-[#007a5a]/5 rounded px-2 py-1 transition-colors w-full text-center"
                        >
                          {cellValue}
                        </button>
                      )}
                    </td>
                  );
                })}
                <td className="p-3 border-l border-gray-100">
                  <p className="text-[10px] text-gray-500 italic leading-relaxed">{row.frameworkReference}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
