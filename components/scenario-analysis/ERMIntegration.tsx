"use client";

import { useState, useMemo, useCallback } from "react";
import type {
  ERMRiskEntry,
  ERMMatrixLikelihood,
  ERMMatrixSeverity,
  ERMCorporateCategory,
  TransitionRisk,
  RiskQuantification,
  NGFSScenarioId,
  PerilImpact,
  HazardType,
} from "@/lib/ghg/scenario-analysis/types";
import {
  ERM_5x5_LIKELIHOOD_LABELS,
  ERM_5x5_SEVERITY_LABELS,
  ERM_CORPORATE_CATEGORY_OPTIONS,
  ERM_REVIEW_CYCLE_OPTIONS,
  NGFS_SCENARIOS,
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
  HAZARD_TYPES,
} from "@/lib/ghg/scenario-analysis/constants";
import { useHazardTypes } from "@/lib/ghg/scenario-analysis/useLciData";
import ERMMatrix from "./ERMMatrix";
import { Save, User, Calendar, Building2, ChevronDown, Info } from "lucide-react";

type TimeHorizonLabel = "SHORT" | "MEDIUM" | "LONG";

type Props = {
  materialRisks: TransitionRisk[];
  quantifications: RiskQuantification[];
  entries: ERMRiskEntry[];
  onEntriesChange: (entries: ERMRiskEntry[]) => void;
  selectedScenarios: NGFSScenarioId[];
  perilImpacts: PerilImpact[];
};

const LIKELIHOOD_MAP: Record<string, ERMMatrixLikelihood> = {
  RARE: "UNLIKELY",
  UNLIKELY: "UNLIKELY",
  POSSIBLE: "POSSIBLE",
  LIKELY: "LIKELY",
  ALMOST_CERTAIN: "ALMOST_CERTAIN",
};

const SEVERITY_MAP: Record<string, ERMMatrixSeverity> = {
  INSIGNIFICANT: "INSIGNIFICANT",
  MINOR: "MINOR",
  MODERATE: "MODERATE",
  MAJOR: "MAJOR",
  SEVERE: "CATASTROPHIC",
};

function deriveSeverity(financialImpact: number): ERMMatrixSeverity {
  if (financialImpact >= 1_000_000) return "CATASTROPHIC";
  if (financialImpact >= 500_000) return "MAJOR";
  if (financialImpact >= 100_000) return "MODERATE";
  if (financialImpact >= 10_000) return "MINOR";
  return "INSIGNIFICANT";
}

function deriveLikelihood(assetCount: number): ERMMatrixLikelihood {
  if (assetCount >= 6) return "ALMOST_CERTAIN";
  if (assetCount >= 4) return "LIKELY";
  if (assetCount >= 2) return "POSSIBLE";
  if (assetCount >= 1) return "UNLIKELY";
  return "IMPOSSIBLE";
}

function getHazardLabel(hazardType: HazardType): string {
  return HAZARD_TYPES.find((h) => h.id === hazardType)?.label || hazardType;
}

export default function ERMIntegration({ materialRisks, quantifications, entries, onEntriesChange, selectedScenarios, perilImpacts }: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(null);
  const [horizonFilter, setHorizonFilter] = useState<TimeHorizonLabel>("SHORT");
  const [scenarioFilter, setScenarioFilter] = useState<string>("ALL");

  const quantMap = useMemo(() => {
    const map: Record<string, RiskQuantification> = {};
    quantifications.forEach((q) => { map[q.riskId] = q; });
    return map;
  }, [quantifications]);

  const enrichedEntries = useMemo(() => {
    const transitionEntries = materialRisks
      .filter((r) => quantMap[r.riskId])
      .map((r) => {
        const q = quantMap[r.riskId];
        const horizon = q.horizons[horizonFilter];
        const likelihood = horizon?.likelihood ? LIKELIHOOD_MAP[horizon.likelihood] || "POSSIBLE" : "POSSIBLE";
        const severity = horizon?.severity || "MODERATE";

        const existing = entries.find((e) => e.riskId === r.riskId);
        return {
          riskId: r.riskId,
          riskName: r.name,
          riskType: "TRANSITION" as const,
          owner: existing?.owner || "",
          reviewCycle: existing?.reviewCycle || "",
          integratedIntoERM: existing?.integratedIntoERM || false,
          corporateCategory: (existing?.corporateCategory || "") as ERMCorporateCategory | "",
          matrixPosition: {
            likelihood,
            severity: SEVERITY_MAP[horizon?.severity] || "MODERATE",
          },
        };
      });

    const physicalEntries: ERMRiskEntry[] = perilImpacts
      .filter((p) => p.financialImpact > 0)
      .map((p) => {
        const riskId = `PHYSICAL-${p.hazardType}`;
        const existing = entries.find((e) => e.riskId === riskId);
        return {
          riskId,
          riskName: getHazardLabel(p.hazardType),
          riskType: "PHYSICAL" as const,
          owner: existing?.owner || "",
          reviewCycle: existing?.reviewCycle || "",
          integratedIntoERM: existing?.integratedIntoERM || false,
          corporateCategory: (existing?.corporateCategory || "") as ERMCorporateCategory | "",
          matrixPosition: {
            likelihood: deriveLikelihood(p.assetCount),
            severity: deriveSeverity(p.financialImpact),
          },
        };
      });

    return [...transitionEntries, ...physicalEntries];
  }, [materialRisks, quantMap, horizonFilter, entries, perilImpacts]);

  const filteredEntries = useMemo(() => {
    return enrichedEntries;
  }, [enrichedEntries]);

  const selectedEntry = enrichedEntries.find((e) => e.riskId === selectedRiskId) || null;

  const updateEntry = useCallback(
    (riskId: string, field: string, value: string | boolean) => {
      const next = enrichedEntries.map((e) => {
        if (e.riskId !== riskId) return e;
        if (field === "owner") return { ...e, owner: value as string };
        if (field === "reviewCycle") return { ...e, reviewCycle: value as string };
        if (field === "integratedIntoERM") return { ...e, integratedIntoERM: value as boolean, corporateCategory: value ? e.corporateCategory : "" };
        if (field === "corporateCategory") return { ...e, corporateCategory: value as ERMCorporateCategory | "" };
        return e;
      });
      onEntriesChange(next);
    },
    [enrichedEntries, onEntriesChange]
  );

  const handleSelectRisk = useCallback((riskId: string) => {
    setSelectedRiskId((prev) => (prev === riskId ? null : riskId));
  }, []);

  if (materialRisks.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-12 text-center">
        <Info size={40} className="mx-auto text-gray-300 mb-3" />
        <p className="text-sm font-medium text-gray-500">No material risks to display</p>
        <p className="text-xs text-gray-400 mt-1">
          Complete the Risk Library and Financial Quantification tabs first.
        </p>
      </div>
    );
  }

  const totalIntegrated = enrichedEntries.filter((e) => e.integratedIntoERM).length;
  const totalWithOwner = enrichedEntries.filter((e) => e.owner).length;

  return (
    <div className="space-y-6">
      {/* Summary + Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-3 mr-auto">
          <div className="bg-white rounded-xl border px-4 py-2">
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Material Risks</span>
            <p className="text-lg font-bold text-[#0f2f4a]">{enrichedEntries.length}</p>
          </div>
          <div className="bg-white rounded-xl border px-4 py-2">
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">ERM Integrated</span>
            <p className="text-lg font-bold text-[#007a5a]">{totalIntegrated}</p>
          </div>
          <div className="bg-white rounded-xl border px-4 py-2">
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Owners Assigned</span>
            <p className="text-lg font-bold text-blue-600">{totalWithOwner}</p>
          </div>
        </div>

        {/* Scenario Filter */}
        <div>
          <label className="text-[9px] text-gray-500 font-medium uppercase tracking-wide block mb-1">Scenario</label>
          <div className="relative">
            <select
              value={scenarioFilter}
              onChange={(e) => setScenarioFilter(e.target.value)}
              className="appearance-none bg-white border rounded-lg px-3 py-2 pr-8 text-xs text-[#0f2f4a] focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
            >
              <option value="ALL">All Scenarios</option>
              {NGFS_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Time Horizon Filter */}
        <div>
          <label className="text-[9px] text-gray-500 font-medium uppercase tracking-wide block mb-1">Time Horizon</label>
          <div className="relative">
            <select
              value={horizonFilter}
              onChange={(e) => setHorizonFilter(e.target.value as TimeHorizonLabel)}
              className="appearance-none bg-white border rounded-lg px-3 py-2 pr-8 text-xs text-[#0f2f4a] focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
            >
              {(["SHORT", "MEDIUM", "LONG"] as const).map((h) => (
                <option key={h} value={h}>{h === "SHORT" ? "Short-term" : h === "MEDIUM" ? "Medium-term" : "Long-term"}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Matrix + Metadata Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Matrix */}
        <div className="xl:col-span-2">
          <ERMMatrix
            entries={filteredEntries}
            selectedRiskId={selectedRiskId}
            onSelectRisk={handleSelectRisk}
          />
        </div>

        {/* Metadata Panel */}
        <div className="xl:col-span-1">
          {selectedEntry ? (
            <ERMPanel
              entry={selectedEntry}
              onChange={updateEntry}
            />
          ) : (
            <div className="bg-white rounded-xl border p-6">
              <div className="text-center py-8">
                <User size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm font-medium text-gray-500">Select a risk badge</p>
                <p className="text-xs text-gray-400 mt-1">Click a numbered badge on the matrix to view and edit ERM metadata</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Risk Summary Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="text-sm font-semibold text-[#0f2f4a]">ERM Risk Register</h3>
          <p className="text-xs text-gray-400 mt-1">All material transition and physical risks with their ERM metadata</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Risk</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Type</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Likelihood</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Severity</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Risk Owner</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Review Cycle</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">ERM</th>
                <th className="p-3 text-left text-[10px] text-gray-500 font-medium uppercase">Corporate Category</th>
              </tr>
            </thead>
            <tbody>
              {enrichedEntries.map((entry) => {
                const isPhysical = entry.riskType === "PHYSICAL";
                const catColor = isPhysical
                  ? { bg: "bg-amber-50", text: "text-amber-700" }
                  : (() => { const r = materialRisks.find((mr) => mr.riskId === entry.riskId); return r ? TRANSITION_RISK_CATEGORY_COLORS[r.category] : { bg: "bg-gray-50", text: "text-gray-700" }; })();
                const catLabel = isPhysical ? "Physical" : (() => { const r = materialRisks.find((mr) => mr.riskId === entry.riskId); return r ? TRANSITION_RISK_CATEGORY_LABELS[r.category] : "Transition"; })();
                const isSelected = entry.riskId === selectedRiskId;
                return (
                  <tr
                    key={entry.riskId}
                    className={`border-t cursor-pointer transition-colors ${isSelected ? "bg-[#007a5a]/[0.04]" : "hover:bg-gray-50/50"}`}
                    onClick={() => handleSelectRisk(entry.riskId)}
                  >
                    <td className="p-3">
                      <p className="text-[11px] font-medium text-[#0f2f4a]">{entry.riskName}</p>
                    </td>
                    <td className="p-3">
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                        {catLabel}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-gray-600">{entry.matrixPosition.likelihood.replace("_", " ")}</td>
                    <td className="p-3 text-[11px] text-gray-600">{entry.matrixPosition.severity}</td>
                    <td className="p-3 text-[11px] text-gray-600">{entry.owner || "—"}</td>
                    <td className="p-3 text-[11px] text-gray-600">{entry.reviewCycle || "—"}</td>
                    <td className="p-3">
                      <span className={`inline-block w-2 h-2 rounded-full ${entry.integratedIntoERM ? "bg-[#007a5a]" : "bg-gray-300"}`} />
                    </td>
                    <td className="p-3 text-[11px] text-gray-600">
                      {entry.corporateCategory ? entry.corporateCategory.replace(/_/g, " ") : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Metadata Panel (inner) ──

function ERMPanel({ entry, onChange }: { entry: ERMRiskEntry; onChange: (riskId: string, field: string, value: string | boolean) => void }) {
  const category = entry.riskType === "TRANSITION" ? "Transition" : "Physical";

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b bg-gray-50">
        <div className="flex items-center gap-2 mb-1">
          <div className={`w-2 h-2 rounded-full ${entry.riskType === "TRANSITION" ? "bg-blue-600" : "bg-amber-600"}`} />
          <span className="text-[9px] text-gray-500 font-medium uppercase tracking-wide">{category} Risk</span>
        </div>
        <p className="text-sm font-semibold text-[#0f2f4a]">{entry.riskName}</p>
      </div>

      <div className="p-4 space-y-4">
        {/* Matrix Position (read-only) */}
        <div>
          <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wide block mb-1">Matrix Position</label>
          <div className="flex gap-2">
            <div className="bg-gray-100 rounded px-2.5 py-1.5 text-[11px] text-gray-700 flex-1">
              <span className="text-gray-400">Likelihood:</span>{" "}
              <span className="font-medium">{entry.matrixPosition.likelihood.replace("_", " ")}</span>
            </div>
            <div className="bg-gray-100 rounded px-2.5 py-1.5 text-[11px] text-gray-700 flex-1">
              <span className="text-gray-400">Severity:</span>{" "}
              <span className="font-medium">{entry.matrixPosition.severity}</span>
            </div>
          </div>
        </div>

        {/* Risk Owner */}
        <div>
          <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wide flex items-center gap-1 mb-1">
            <User size={10} /> Risk Owner
          </label>
          <input
            type="text"
            value={entry.owner}
            onChange={(e) => onChange(entry.riskId, "owner", e.target.value)}
            placeholder="e.g. Chief Risk Officer"
            className="w-full border rounded-lg px-3 py-2 text-[11px] text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
          />
        </div>

        {/* Review Cycle */}
        <div>
          <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wide flex items-center gap-1 mb-1">
            <Calendar size={10} /> Review Cycle
          </label>
          <select
            value={entry.reviewCycle}
            onChange={(e) => onChange(entry.riskId, "reviewCycle", e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-[11px] text-black focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
          >
            <option value="">Select...</option>
            {ERM_REVIEW_CYCLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* ERM Toggle */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wide flex items-center gap-1">
              <Building2 size={10} /> Integrated into central ERM system?
            </label>
            <button
              onClick={() => onChange(entry.riskId, "integratedIntoERM", !entry.integratedIntoERM)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                entry.integratedIntoERM ? "bg-[#007a5a]" : "bg-gray-300"
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  entry.integratedIntoERM ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
          <p className="text-[10px] text-gray-400">Toggle Yes to map this climate risk to a corporate risk taxonomy category</p>
        </div>

        {/* Corporate Category (conditional) */}
        {entry.integratedIntoERM && (
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <label className="text-[10px] text-blue-700 font-medium uppercase tracking-wide block mb-1.5">
              Corporate Risk Category
            </label>
            <select
              value={entry.corporateCategory}
              onChange={(e) => onChange(entry.riskId, "corporateCategory", e.target.value)}
              className="w-full border border-blue-200 rounded-lg px-3 py-2 text-[11px] text-black bg-white focus:outline-none focus:ring-1 focus:ring-blue-300 focus:border-blue-400"
            >
              <option value="">Select category...</option>
              {ERM_CORPORATE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <p className="text-[9px] text-blue-600 mt-1.5">
              This risk will be tracked in the central ERM register under the selected taxonomy
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
