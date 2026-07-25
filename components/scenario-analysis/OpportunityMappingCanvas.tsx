"use client";

import { useState, useCallback } from "react";
import type {
  TransitionRisk,
  MappedOpportunity,
  OpportunityCategory,
  OpportunityDef,
} from "@/lib/ghg/scenario-analysis/types";
import {
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";
import { useOpportunityLibrary } from "@/lib/ghg/scenario-analysis/useLciData";
import OpportunityLibrary from "./OpportunityLibrary";
import OpportunityCard from "./OpportunityCard";
import { ArrowRight, Link2, AlertTriangle, Plus } from "lucide-react";

type Props = {
  materialRisks: TransitionRisk[];
  mappings: MappedOpportunity[];
  onMappingsChange: (mappings: MappedOpportunity[]) => void;
};

export default function OpportunityMappingCanvas({
  materialRisks,
  mappings,
  onMappingsChange,
}: Props) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const { data: OPPORTUNITY_LIBRARY } = useOpportunityLibrary();

  const handleAddToCanvas = useCallback(
    (opp: OpportunityDef) => {
      const exists = mappings.find((m) => m.opportunityId === opp.id);
      if (exists) return;

      const newMapping: MappedOpportunity = {
        company: "",
        financialYear: "",
        opportunityId: opp.id,
        opportunityName: opp.name,
        category: opp.category,
        mappedRiskId: "",
        mappedRiskName: "",
        notes: "",
        solutionInfo: opp.solutionInfo,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      onMappingsChange([...mappings, newMapping]);
    },
    [mappings, onMappingsChange]
  );

  const handleMap = useCallback(
    (opportunityId: string, riskId: string, riskName: string) => {
      onMappingsChange(
        mappings.map((m) =>
          m.opportunityId === opportunityId
            ? { ...m, mappedRiskId: riskId, mappedRiskName: riskName, updatedAt: new Date() }
            : m
        )
      );
    },
    [mappings, onMappingsChange]
  );

  const handleUnmap = useCallback(
    (opportunityId: string) => {
      onMappingsChange(
        mappings.map((m) =>
          m.opportunityId === opportunityId
            ? { ...m, mappedRiskId: "", mappedRiskName: "", updatedAt: new Date() }
            : m
        )
      );
    },
    [mappings, onMappingsChange]
  );

  const handleUpdateNotes = useCallback(
    (opportunityId: string, notes: string) => {
      onMappingsChange(
        mappings.map((m) =>
          m.opportunityId === opportunityId ? { ...m, notes, updatedAt: new Date() } : m
        )
      );
    },
    [mappings, onMappingsChange]
  );

  const handleUpdateMapping = useCallback(
    (opportunityId: string, updates: Partial<MappedOpportunity>) => {
      onMappingsChange(
        mappings.map((m) =>
          m.opportunityId === opportunityId ? { ...m, ...updates, updatedAt: new Date() } : m
        )
      );
    },
    [mappings, onMappingsChange]
  );

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const next = [...mappings];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      onMappingsChange(next);
    },
    [mappings, onMappingsChange]
  );

  const mappedCount = mappings.filter((m) => m.mappedRiskId).length;
  const unmappedCount = mappings.filter((m) => !m.mappedRiskId).length;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#007a5a]/10 flex items-center justify-center">
              <AlertTriangle size={16} className="text-[#007a5a]" />
            </div>
            <span className="text-xs text-gray-500">Material Risks</span>
          </div>
          <p className="text-2xl font-bold text-[#0f2f4a]">{materialRisks.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <Link2 size={16} className="text-green-600" />
            </div>
            <span className="text-xs text-gray-500">Mapped Opportunities</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{mappedCount}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <Plus size={16} className="text-amber-600" />
            </div>
            <span className="text-xs text-gray-500">Unmapped (Awaiting Link)</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{unmappedCount}</p>
        </div>
      </div>

      {/* Main Layout: Library sidebar + Split Canvas */}
      <div className="grid grid-cols-12 gap-4">
        {/* Opportunity Library Sidebar */}
        <div className="col-span-4">
          <OpportunityLibrary
            materialRisks={materialRisks}
            mappings={mappings}
            onAddToCanvas={handleAddToCanvas}
          />
        </div>

        {/* Split Canvas */}
        <div className="col-span-8">
          <div className="bg-white rounded-xl border overflow-hidden">
            {/* Header */}
            <div className="px-5 py-3 border-b bg-gray-50">
              <h4 className="text-sm font-semibold text-[#0f2f4a]">Risk → Opportunity Mapping Canvas</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 min-h-[600px]">
              {/* Left: Identified Risks */}
              <div className="border-r p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <h5 className="text-xs font-semibold text-[#0f2f4a]">Identified Risks</h5>
                  <span className="text-xs text-gray-400">{materialRisks.length}</span>
                </div>

                {materialRisks.length === 0 ? (
                  <div className="text-center py-12">
                    <AlertTriangle size={20} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-400">No material risks identified</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">Add risks in the Risk Library tab</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {materialRisks.map((risk) => {
                      const catColor = TRANSITION_RISK_CATEGORY_COLORS[risk.category];
                      const linkedOpps = mappings.filter(
                        (m) => m.mappedRiskId === risk.riskId
                      );

                      return (
                        <div
                          key={risk.riskId}
                          className="border border-gray-200 hover:border-gray-300 rounded-lg p-3 transition-all"
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                                  {TRANSITION_RISK_CATEGORY_LABELS[risk.category]}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-[#0f2f4a] leading-tight">{risk.name}</p>
                            </div>
                            <span className="text-xs text-gray-400 shrink-0">
                              {linkedOpps.length} opp{linkedOpps.length !== 1 ? "s" : ""}
                            </span>
                          </div>

                          {/* Linked opportunities inline */}
                          {linkedOpps.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-100 space-y-1">
                              {linkedOpps.map((m) => {
                                const oppColor = OPPORTUNITY_CATEGORY_COLORS[m.category];
                                return (
                                  <div key={m.opportunityId} className="flex items-center gap-1.5">
                                    <ArrowRight size={8} className="text-gray-300 shrink-0" />
                                    <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${oppColor.bg} ${oppColor.text}`}>
                                      {OPPORTUNITY_CATEGORY_LABELS[m.category]}
                                    </span>
                                    <span className="text-xs text-[#0f2f4a] truncate">{m.opportunityName}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Mapped Opportunities */}
              <div className="p-4 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-[#007a5a]" />
                  <h5 className="text-xs font-semibold text-[#0f2f4a]">Mapped Opportunities</h5>
                  <span className="text-xs text-gray-400">{mappings.length}</span>
                </div>

                {mappings.length === 0 ? (
                  <div className="text-center py-12">
                    <Plus size={20} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-400">
                      Click opportunities in the library to add them here, then select which risk each mitigates.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 overflow-y-auto max-h-[550px] pr-1 flex-1">
                    {mappings.map((m, idx) => {
                      const oppDef = OPPORTUNITY_LIBRARY.find((o: OpportunityDef) => o.id === m.opportunityId);
                      if (!oppDef) return null;

                      return (
                        <OpportunityCard
                          key={m.opportunityId}
                          opportunity={oppDef}
                          materialRisks={materialRisks}
                          mapping={m}
                          onMap={handleMap}
                          onUnmap={handleUnmap}
                          onUpdateNotes={() => {}}
                          onUpdateMapping={handleUpdateMapping}
                          dragIndex={mappings.indexOf(m)}
                          onDragStart={setDragIdx}
                          onDrop={(toIndex) => {
                            if (dragIdx !== null) handleReorder(dragIdx, toIndex);
                            setDragIdx(null);
                          }}
                          isDragOver={dragIdx !== null && dragIdx !== mappings.indexOf(m)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
