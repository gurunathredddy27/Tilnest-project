"use client";

import type { TransitionRisk, MappedOpportunity, OpportunityCategory } from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";
import { Link2, Unlink, GripVertical, ChevronDown, ArrowRightCircle, CheckCircle, ExternalLink, Loader } from "lucide-react";
import { useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { sectorToActionType } from "../ghg/transition-planning/SolutionBrowser";

type Props = {
  opportunity: {
    id: string;
    name: string;
    category: OpportunityCategory;
    description: string;
    mitigatesRiskCategories: string[];
    source: string;
  };
  materialRisks: TransitionRisk[];
  mapping?: MappedOpportunity;
  onMap: (opportunityId: string, riskId: string, riskName: string) => void;
  onUnmap: (opportunityId: string) => void;
  onUpdateNotes: (opportunityId: string, notes: string) => void;
  onUpdateMapping?: (opportunityId: string, updates: Partial<MappedOpportunity>) => void;
  isSidebar?: boolean;
  dragIndex?: number;
  onDragStart?: (index: number) => void;
  onDrop?: (index: number) => void;
  isDragOver?: boolean;
};

export default function OpportunityCard({
  opportunity,
  materialRisks,
  mapping,
  onMap,
  onUnmap,
  onUpdateNotes,
  onUpdateMapping,
  isSidebar = false,
  dragIndex,
  onDragStart,
  onDrop,
  isDragOver = false,
}: Props) {
  const [showRiskDropdown, setShowRiskDropdown] = useState(false);
  const catColor = OPPORTUNITY_CATEGORY_COLORS[opportunity.category];
  const isMapped = !!mapping && !!mapping.mappedRiskId;

  const compatibleRisks = materialRisks.filter((r) =>
    opportunity.mitigatesRiskCategories.includes(r.category)
  );
  const otherRisks = materialRisks.filter(
    (r) => !opportunity.mitigatesRiskCategories.includes(r.category)
  );

  return (
    <div
      draggable={!isSidebar && dragIndex !== undefined}
      onDragStart={(e) => {
        if (dragIndex === undefined) return;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(dragIndex));
        onDragStart?.(dragIndex);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (dragIndex === undefined) return;
        onDrop?.(dragIndex);
      }}
      onDragEnd={() => onDragStart?.(-1)}
      className={`border rounded-xl p-4 transition-all group ${
        isMapped
          ? `${catColor.border} bg-white ring-1 ring-offset-1 ring-current/10`
          : "border-gray-200 bg-white hover:shadow-md"
      } ${isDragOver ? "ring-2 ring-[#007a5a]/40 border-[#007a5a]/40" : ""}`}
    >
      <div className="flex items-start gap-3">
        {!isSidebar && (
          <GripVertical size={14} className="text-gray-300 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
        <div className="flex-1 min-w-0">
          {/* Category badge */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
              {OPPORTUNITY_CATEGORY_LABELS[opportunity.category]}
            </span>
            <span className="text-[10px] text-gray-400">{opportunity.source}</span>
          </div>

          {/* Name & description */}
          <p className="text-xs font-semibold text-[#0f2f4a] leading-tight">{opportunity.name}</p>
          <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">{opportunity.description}</p>

          {/* Mitigates risk tags */}
          <div className="flex flex-wrap gap-1 mt-2">
            {opportunity.mitigatesRiskCategories.map((cat) => {
              const rc = TRANSITION_RISK_CATEGORY_COLORS[cat as keyof typeof TRANSITION_RISK_CATEGORY_COLORS];
              return (
                <span key={cat} className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${rc?.bg || "bg-gray-100"} ${rc?.text || "text-gray-600"}`}>
                  mitigates {TRANSITION_RISK_CATEGORY_LABELS[cat as keyof typeof TRANSITION_RISK_CATEGORY_LABELS] || cat}
                </span>
              );
            })}
          </div>

          {/* Solution info (from Solutions Library) */}
          {mapping?.solutionInfo && (
            <div className="mt-2 space-y-0.5">
              {mapping.solutionInfo.effectivenessTCO2ePerUnit != null ? (
                <p className="text-[10px] text-gray-500">
                  Impact: {mapping.solutionInfo.effectivenessTCO2ePerUnit.toLocaleString()} tCO₂e/yr per {mapping.solutionInfo.adoptionUnit || "unit"}
                </p>
              ) : (
                <p className="text-[10px] text-amber-600 font-medium">
                  Effectiveness data unavailable — high uncertainty
                </p>
              )}
              {mapping.solutionInfo.costUsdPerTCO2e != null && (
                <p className="text-[10px] text-gray-500">
                  Cost: ${mapping.solutionInfo.costUsdPerTCO2e.toFixed(2)}/tCO₂e
                </p>
              )}
              <p className="text-[10px] text-gray-400">
                {mapping.solutionInfo.sector}{mapping.solutionInfo.cluster ? ` — ${mapping.solutionInfo.cluster}` : ""}
              </p>
            </div>
          )}

          {/* Mapping area (only in canvas, not sidebar) */}
          {!isSidebar && (
            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
              {isMapped ? (
                <div className="flex items-center gap-2">
                  <Link2 size={12} className="text-[#007a5a] shrink-0" />
                  <span className="text-xs text-gray-500">Mitigates:</span>
                  <span className="text-xs font-semibold text-[#007a5a] truncate">
                    {mapping!.mappedRiskName}
                  </span>
                  <button
                    onClick={() => onUnmap(opportunity.id)}
                    className="ml-auto text-gray-300 hover:text-red-500 shrink-0"
                    title="Remove mapping"
                  >
                    <Unlink size={12} />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <button
                    onClick={() => setShowRiskDropdown(!showRiskDropdown)}
                    className="w-full flex items-center justify-between border border-dashed border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-500 hover:border-[#007a5a] hover:text-[#007a5a] transition-colors"
                  >
                    <span>Select risk to mitigate...</span>
                    <ChevronDown size={12} />
                  </button>

                  {showRiskDropdown && (
                    <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-white border rounded-xl shadow-xl max-h-[200px] overflow-y-auto">
                      {compatibleRisks.length > 0 && (
                        <div>
                          <p className="px-3 py-1.5 text-[10px] font-medium text-[#007a5a] bg-[#007a5a]/[0.04] sticky top-0">
                            Compatible Risks
                          </p>
                          {compatibleRisks.map((r) => {
                            const rc = TRANSITION_RISK_CATEGORY_COLORS[r.category];
                            return (
                              <button
                                key={r.riskId}
                                onClick={() => {
                                  onMap(opportunity.id, r.riskId, r.name);
                                  setShowRiskDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 border-b border-gray-50"
                              >
                                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${rc.bg} ${rc.text}`}>
                                  {TRANSITION_RISK_CATEGORY_LABELS[r.category]}
                                </span>
                                <span className="text-xs text-[#0f2f4a] truncate">{r.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {otherRisks.length > 0 && (
                        <div>
                          <p className="px-3 py-1.5 text-[10px] font-medium text-gray-400 bg-gray-50 sticky top-0">
                            Other Material Risks
                          </p>
                          {otherRisks.map((r) => {
                            const rc = TRANSITION_RISK_CATEGORY_COLORS[r.category];
                            return (
                              <button
                                key={r.riskId}
                                onClick={() => {
                                  onMap(opportunity.id, r.riskId, r.name);
                                  setShowRiskDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 border-b border-gray-50 opacity-60"
                              >
                                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${rc.bg} ${rc.text}`}>
                                  {TRANSITION_RISK_CATEGORY_LABELS[r.category]}
                                </span>
                                <span className="text-xs text-[#0f2f4a] truncate">{r.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {materialRisks.length === 0 && (
                        <p className="px-3 py-4 text-xs text-gray-400 text-center">
                          No material risks found. Add risks in the Risk Library tab first.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Transition Action bridge (only for solution-sourced opportunities) */}
              {mapping?.solutionInfo && (
                <TransitionActionBridge
                  mapping={mapping}
                  opportunityId={opportunity.id}
                  onUpdateMapping={onUpdateMapping}
                />
              )}
            </div>
          )}

          {/* Sidebar: show mapped risk badge */}
          {isSidebar && isMapped && (
            <div className="mt-2 flex items-center gap-1.5">
              <Link2 size={10} className="text-[#007a5a]" />
              <span className="text-[10px] font-medium text-[#007a5a] truncate">{mapping!.mappedRiskName}</span>
            </div>
          )}

          {/* Sidebar: show transition action badge */}
          {isSidebar && mapping?.solutionInfo && mapping?.transitionActionId && (
            <div className="mt-1.5 flex items-center gap-1">
              <CheckCircle size={10} className="text-[#0B8F72]" />
              <span className="text-[10px] text-[#0B8F72]">Transition action created</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TransitionActionBridge({
  mapping,
  opportunityId,
  onUpdateMapping,
}: {
  mapping?: MappedOpportunity;
  opportunityId: string;
  onUpdateMapping?: (opportunityId: string, updates: Partial<MappedOpportunity>) => void;
}) {
  const { company, financialYear } = useCompany();
  const [creating, setCreating] = useState(false);

  if (!mapping?.solutionInfo) return null;

  const handleCreateAction = useCallback(async () => {
    if (!company || !financialYear) return;
    setCreating(true);
    try {
      const actionType = sectorToActionType(mapping.solutionInfo!.sector);
      const effectiveness = mapping.solutionInfo!.effectivenessTCO2ePerUnit || 0;
      const body = {
        _action: "create",
        company,
        financialYear,
        opportunityId,
        name: mapping.opportunityName || mapping.solutionInfo!.sector + " Solution",
        type: actionType,
        status: "PLANNED",
        targetYear: 2030,
        description: `From Scenario Analysis opportunity: ${mapping.solutionInfo!.sector} — ${mapping.solutionInfo!.cluster}`,
        capitalInvestment: 0,
        expectedEnergySavingsKwh: 0,
        currentUtilityRate: 0.25,
        expectedEmissionReductionPct: 0,
        baselineScope1: 0,
        baselineScope2: 0,
        baselineScope3: 0,
        solutionSource: mapping.solutionInfo!.source,
        solutionName: mapping.opportunityName,
        solutionSector: mapping.solutionInfo!.sector,
        solutionCluster: mapping.solutionInfo!.cluster,
        solutionAdoptionUnit: mapping.solutionInfo!.adoptionUnit || "",
        solutionEffectivenessTCO2ePerUnit: effectiveness || null,
        solutionClassification: "WORTHWHILE",
        adoptionUnits: effectiveness > 0 ? 1 : 0,
        annualReductionTCO2e: effectiveness,
      };
      const params = new URLSearchParams({ company, fy: financialYear });
      const res = await fetch(`/api/ghg/transition-planning?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success && data.insertedId) {
        onUpdateMapping?.(opportunityId, { transitionActionId: data.insertedId.toString() });
      }
    } catch {
    } finally {
      setCreating(false);
    }
  }, [company, financialYear, mapping, opportunityId, onUpdateMapping]);

  if (mapping.transitionActionId) {
    return (
      <div className="flex items-center gap-1.5 pt-1">
        <CheckCircle size={12} className="text-[#0B8F72] shrink-0" />
        <span className="text-[10px] text-[#0B8F72] font-medium">Transition Action created</span>
        <a
          href="/dashboard/transition-planning"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto flex items-center gap-0.5 text-[10px] text-[#007a5a] hover:underline"
        >
          View <ExternalLink size={10} />
        </a>
      </div>
    );
  }

  return (
    <button
      onClick={handleCreateAction}
      disabled={creating || !company}
      className="w-full flex items-center justify-center gap-1.5 border border-dashed border-[#0B8F72]/40 rounded-lg px-3 py-1.5 text-[10px] font-medium text-[#0B8F72] hover:bg-[#0B8F72]/5 disabled:opacity-50 transition-colors"
    >
      {creating ? (
        <Loader size={12} className="animate-spin" />
      ) : (
        <ArrowRightCircle size={12} />
      )}
      {creating ? "Creating..." : "Create Transition Action"}
    </button>
  );
}
