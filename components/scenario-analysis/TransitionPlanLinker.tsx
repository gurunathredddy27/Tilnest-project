"use client";

import { useState, useRef, useEffect } from "react";
import type { MappedOpportunity, KPIAlignment, CorporateKPI } from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
  CORPORATE_KPI_CATALOG,
} from "@/lib/ghg/scenario-analysis/constants";
import { Link2, Unlink, Target, Plus, Save } from "lucide-react";

type Props = {
  mappedOpportunities: MappedOpportunity[];
  alignments: KPIAlignment[];
  onAlignmentsChange: (alignments: KPIAlignment[]) => void;
};

export default function TransitionPlanLinker({
  mappedOpportunities,
  alignments,
  onAlignmentsChange,
}: Props) {
  const [addingForOpp, setAddingForOpp] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!addingForOpp) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAddingForOpp(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [addingForOpp]);

  const getAlignment = (oppId: string) => alignments.find((a) => a.opportunityId === oppId);
  const linkedOppIds = new Set(alignments.map((a) => a.opportunityId));

  const addAlignment = (oppId: string, kpi: CorporateKPI) => {
    const opp = mappedOpportunities.find((o) => o.opportunityId === oppId);
    if (!opp) return;

    const newAlignment: KPIAlignment = {
      company: "",
      financialYear: "",
      opportunityId: oppId,
      opportunityName: opp.opportunityName,
      kpiId: kpi.id,
      kpiName: kpi.name,
      contributionValue: 0,
      contributionUnit: kpi.unit,
      notes: "",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    onAlignmentsChange([...alignments, newAlignment]);
    setAddingForOpp(null);
  };

  const updateAlignment = (oppId: string, field: string, value: string | number) => {
    onAlignmentsChange(
      alignments.map((a) =>
        a.opportunityId === oppId ? { ...a, [field]: value, updatedAt: new Date() } : a
      )
    );
  };

  const removeAlignment = (oppId: string) => {
    onAlignmentsChange(alignments.filter((a) => a.opportunityId !== oppId));
  };

  const kpiProgress = CORPORATE_KPI_CATALOG.map((kpi) => {
    const linked = alignments.filter((a) => a.kpiId === kpi.id);
    const totalContribution = linked.reduce((sum, a) => sum + a.contributionValue, 0);
    const range = kpi.targetValue - kpi.baselineValue;
    const progress = range !== 0 ? Math.min(100, Math.abs(totalContribution / range) * 100) : 0;
    return { kpi, linked, totalContribution, progress };
  });

  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center gap-2 mb-4">
        <Target size={16} className="text-[#007a5a]" />
        <h3 className="text-sm font-semibold text-[#0f2f4a]">Transition Plan Linker</h3>
        <span className="text-[10px] text-gray-400 ml-auto">
          {alignments.length} alignment{alignments.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* KPI Progress Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {kpiProgress.map(({ kpi, linked, totalContribution, progress }) => (
          <div key={kpi.id} className="border rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] font-semibold text-[#0f2f4a] truncate">{kpi.name}</p>
              <span className="text-[9px] text-gray-400 shrink-0">{linked.length} link{linked.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-1.5">
              <div
                className="h-full bg-[#007a5a] rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-gray-400">
              <span>Baseline: {kpi.baselineValue.toLocaleString()} {kpi.unit}</span>
              <span>Target ({kpi.targetYear}): {kpi.targetValue.toLocaleString()} {kpi.unit}</span>
            </div>
            {linked.length > 0 && (
              <div className="mt-2 pt-2 border-t border-gray-100 space-y-1">
                {linked.map((a) => (
                  <div key={a.opportunityId} className="flex items-center gap-1.5">
                    <Link2 size={8} className="text-[#007a5a] shrink-0" />
                    <span className="text-[9px] text-[#0f2f4a] truncate">{a.opportunityName}</span>
                    <span className="text-[9px] text-gray-400 ml-auto">
                      {a.contributionValue > 0 ? "+" : ""}{a.contributionValue.toLocaleString()} {a.contributionUnit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Per-Opportunity Linker Table */}
      <div className="border-t pt-4">
        <h4 className="text-xs font-semibold text-[#0f2f4a] mb-3">Map Opportunities to Corporate KPIs</h4>

        {mappedOpportunities.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-400">
            No mapped opportunities. Link opportunities to risks in the Opportunity Sandbox tab first.
          </div>
        ) : (
          <div className="space-y-2">
            {mappedOpportunities.map((opp) => {
              const alignment = getAlignment(opp.opportunityId);
              const catColor = OPPORTUNITY_CATEGORY_COLORS[opp.category];

              return (
                <div key={opp.opportunityId} className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                      {OPPORTUNITY_CATEGORY_LABELS[opp.category]}
                    </span>
                    <span className="text-[11px] font-semibold text-[#0f2f4a]">{opp.opportunityName}</span>
                    {opp.mappedRiskName && (
                      <span className="text-[9px] text-gray-400">→ {opp.mappedRiskName}</span>
                    )}
                  </div>

                  {alignment ? (
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-[#007a5a]">
                        <Link2 size={10} />
                        <span className="font-medium">{alignment.kpiName}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-gray-400">Contribution:</span>
                        <input
                          type="number"
                          value={alignment.contributionValue || ""}
                          onChange={(e) =>
                            updateAlignment(opp.opportunityId, "contributionValue", e.target.value === "" ? 0 : Number(e.target.value))
                          }
                          className="w-24 border rounded px-2 py-1 text-[10px] text-black"
                          placeholder="0"
                        />
                        <span className="text-[9px] text-gray-400">{alignment.contributionUnit}</span>
                      </div>
                      <button
                        onClick={() => removeAlignment(opp.opportunityId)}
                        className="text-gray-300 hover:text-red-500 ml-auto"
                      >
                        <Unlink size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="relative mt-1" ref={dropdownRef}>
                      <button
                        onClick={() => setAddingForOpp(addingForOpp === opp.opportunityId ? null : opp.opportunityId)}
                        className="flex items-center gap-1.5 border border-dashed border-gray-300 rounded-lg px-3 py-1.5 text-[10px] text-gray-500 hover:border-[#007a5a] hover:text-[#007a5a] transition-colors"
                      >
                        <Plus size={10} />
                        Link to corporate KPI
                      </button>

                      {addingForOpp === opp.opportunityId && (
                        <div className="absolute z-20 top-full mt-1 left-0 bg-white border rounded-xl shadow-xl w-80 max-h-[180px] overflow-y-auto">
                          {CORPORATE_KPI_CATALOG.map((kpi) => (
                            <button
                              key={kpi.id}
                              onClick={() => addAlignment(opp.opportunityId, kpi)}
                              className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center justify-between border-b border-gray-50"
                            >
                              <div>
                                <p className="text-[10px] font-medium text-[#0f2f4a]">{kpi.name}</p>
                                <p className="text-[9px] text-gray-400">Target: {kpi.targetValue.toLocaleString()} {kpi.unit} by {kpi.targetYear}</p>
                              </div>
                              <Target size={10} className="text-gray-300" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
