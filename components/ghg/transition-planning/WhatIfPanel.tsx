"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Search, Plus, Trash2, ArrowLeft, FlaskConical } from "lucide-react";
import { sectorToActionType } from "./SolutionBrowser";

type BrowseSolution = {
  _id?: string;
  solutionName: string;
  source: string;
  sector: string;
  cluster: string;
  classification: string;
  adoptionUnit: string;
  effectivenessTCO2ePerUnit: number | null;
  effectivenessUnit: string;
  costUsdPerTCO2e: number | null;
};

type ScenarioItem = {
  solution: BrowseSolution;
  adoptionMode: "pct_of_baseline" | "unit_count";
  scope: "scope1" | "scope2" | "scope3";
  adoptionPct: number;
  adoptionUnits: number;
  annualReductionTCO2e: number;
};

type Props = {
  baseline: { scope1: number; scope2: number; scope3: number } | null;
  onClose: () => void;
  onApplied: () => void;
};

const CLASS_BADGES: Record<string, string> = {
  HIGHLY_RECOMMENDED: "bg-green-100 text-green-700",
  WORTHWHILE: "bg-blue-100 text-blue-700",
  KEEP_WATCHING: "bg-yellow-100 text-yellow-700",
  NOT_RECOMMENDED: "bg-red-100 text-red-700",
  COMING_SOON: "bg-gray-100 text-gray-500",
};

const SCOPES = [
  { value: "scope1", label: "Scope 1 (Direct)", color: "green" },
  { value: "scope2", label: "Scope 2 (Electricity)", color: "blue" },
  { value: "scope3", label: "Scope 3 (Supply Chain)", color: "purple" },
] as const;

export default function WhatIfPanel({ baseline, onClose, onApplied }: Props) {
  const { company, financialYear } = useCompany();

  const [solutions, setSolutions] = useState<BrowseSolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeSector, setActiveSector] = useState("ALL");
  const [sectors, setSectors] = useState<string[]>([]);
  const [selectedSolution, setSelectedSolution] = useState<BrowseSolution | null>(null);

  const [adoptionMode, setAdoptionMode] = useState<"pct_of_baseline" | "unit_count">("pct_of_baseline");
  const [scope, setScope] = useState<"scope1" | "scope2" | "scope3">("scope2");
  const [adoptionPct, setAdoptionPct] = useState(20);
  const [adoptionUnits, setAdoptionUnits] = useState(100);
  const [scenario, setScenario] = useState<ScenarioItem[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (activeSector !== "ALL") params.set("sector", activeSector);
      params.set("limit", "200");
      const res = await fetch(`/api/transition/solutions/catalog?${params}`);
      const data = await res.json();
      if (data.success) {
        setSolutions(data.solutions);
        if (sectors.length === 0) {
          const unique = [...new Set(data.solutions.map((s: BrowseSolution) => s.sector).filter(Boolean))].sort() as string[];
          setSectors(unique);
        }
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, [search, activeSector, sectors.length]);

  useEffect(() => { fetchCatalog(); }, [fetchCatalog]);

  const baselineValue = baseline?.[scope] || 0;

  const previewReduction = useMemo(() => {
    if (!selectedSolution || selectedSolution.effectivenessTCO2ePerUnit == null) return 0;
    if (adoptionMode === "pct_of_baseline") {
      return baselineValue * (adoptionPct / 100);
    }
    return adoptionUnits * selectedSolution.effectivenessTCO2ePerUnit;
  }, [selectedSolution, adoptionMode, adoptionPct, adoptionUnits, baselineValue]);

  const totalScenarioReduction = useMemo(() => {
    return scenario.reduce((s, item) => s + item.annualReductionTCO2e, 0);
  }, [scenario]);

  const [duplicateWarning, setDuplicateWarning] = useState("");

  const handleAddToScenario = () => {
    if (!selectedSolution) return;
    const dup = scenario.find((s) => s.solution._id === selectedSolution._id && s.scope === scope);
    if (dup) {
      setDuplicateWarning(`"${selectedSolution.solutionName}" already added for ${scope.replace("scope", "Scope ")}`);
      return;
    }
    setDuplicateWarning("");
    const effectiveUnits = adoptionMode === "pct_of_baseline" ? 0 : adoptionUnits;
    const item: ScenarioItem = {
      solution: selectedSolution,
      adoptionMode,
      scope,
      adoptionPct,
      adoptionUnits: effectiveUnits,
      annualReductionTCO2e: previewReduction,
    };
    setScenario((prev) => [...prev, item]);
    setSelectedSolution(null);
    setAdoptionPct(20);
    setAdoptionUnits(100);
  };

  const handleRemoveScenarioItem = (index: number) => {
    setScenario((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApply = async () => {
    if (scenario.length === 0) return;
    setSaving(true);
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const results = [];
      for (const item of scenario) {
        const actionType = sectorToActionType(item.solution.sector);
        const scopeLabel = item.scope.replace("scope", "Scope ");
        const desc = `Sector: ${item.solution.sector} | Cluster: ${item.solution.cluster} | Source: ${item.solution.source} | ${item.adoptionMode === "pct_of_baseline" ? `${item.adoptionPct}% of ${scopeLabel}` : `${item.adoptionUnits} ${item.solution.adoptionUnit}`}`;
        const body = {
          _action: "create",
          company: company || "",
          financialYear,
          name: item.solution.solutionName + (scenario.length > 1 ? ` (${scopeLabel})` : ""),
          type: actionType,
          status: "PLANNED",
          location: "",
          assignedOwner: "",
          targetYear: 2030,
          description: desc,
          capitalInvestment: 0,
          expectedEnergySavingsKwh: 0,
          currentUtilityRate: 0.25,
          expectedEmissionReductionPct: 0,
          baselineScope1: baseline?.scope1 || 0,
          baselineScope2: baseline?.scope2 || 0,
          baselineScope3: baseline?.scope3 || 0,
          solutionSource: item.solution.source,
          solutionName: item.solution.solutionName,
          solutionSector: item.solution.sector,
          solutionCluster: item.solution.cluster,
          solutionAdoptionUnit: item.solution.adoptionUnit || "",
          solutionEffectivenessTCO2ePerUnit: item.solution.effectivenessTCO2ePerUnit,
          solutionClassification: item.solution.classification,
          adoptionUnits: item.adoptionUnits,
          annualReductionTCO2e: item.annualReductionTCO2e,
        };
        const res = await fetch(`/api/ghg/transition-planning?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (data.success) results.push(data);
      }
      if (results.length > 0) onApplied();
    } catch (err) {
      alert("Failed to apply scenario: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-4xl max-h-[92vh] flex flex-col">
        {/* Fixed header — matches ActionModal styling */}
        <div className="shrink-0 sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <ArrowLeft size={18} />
            </button>
            <h2 className="text-lg font-semibold text-[#0F2F4A]">Scenario Builder</h2>
          </div>
          <div className="flex items-center gap-2">
            {scenario.length > 0 && (
              <button
                onClick={handleApply}
                disabled={saving}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium bg-[#0B8F72] text-white hover:bg-[#0B8F72]/90 disabled:opacity-50 transition-colors"
              >
                {saving ? "Creating..." : `Create ${scenario.length} Action${scenario.length > 1 ? "s" : ""}`}
              </button>
            )}
            <button onClick={onClose} className="text-xl text-gray-500 hover:text-black leading-none">✕</button>
          </div>
        </div>

        {/* Body: two independently scrollable panels */}
        <div className="flex flex-1 min-h-0">
          {/* ── Left Panel: Solutions Library ── */}
          <div className="w-1/2 flex flex-col min-h-0 border-r border-gray-200">
            {/* Sticky filters */}
            <div className="shrink-0 bg-white px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search solutions..."
                    className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#0B8F72]/30 focus:border-[#0B8F72]"
                  />
                </div>
                <select
                  value={activeSector}
                  onChange={(e) => setActiveSector(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none focus:ring-1 focus:ring-[#0B8F72]/30 focus:border-[#0B8F72]"
                >
                  <option value="ALL">All Sectors</option>
                  {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Scrollable solution cards */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {loading ? (
                <div className="py-8 text-center text-sm text-gray-400">Loading solutions...</div>
              ) : solutions.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-400">No solutions found.</div>
              ) : (
                <div className="space-y-2">
                  {solutions.map((sol, i) => {
                    const isSelected = selectedSolution?._id === sol._id;
                    return (
                      <button
                        key={sol._id || i}
                        onClick={() => setSelectedSolution(isSelected ? null : sol)}
                        className={`w-full text-left rounded-lg border px-3 py-2.5 transition-colors ${
                          isSelected
                            ? "border-[#0B8F72] bg-green-50"
                            : "border-gray-200 hover:border-[#0B8F72]/40 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-black truncate">{sol.solutionName}</p>
                            <p className="text-xs text-gray-500 mt-0.5 truncate">{sol.sector}</p>
                          </div>
                          <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium ${CLASS_BADGES[sol.classification] || "bg-gray-100 text-gray-600"}`}>
                            {sol.classification.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-400">
                          {sol.effectivenessTCO2ePerUnit != null
                            ? `${sol.effectivenessTCO2ePerUnit.toLocaleString()} ${sol.effectivenessUnit || "tCO₂e/yr"}${sol.adoptionUnit && sol.adoptionUnit !== "—" ? ` per ${sol.adoptionUnit}` : ""}`
                            : <span className="text-amber-500 font-medium">Effectiveness data unavailable</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Right Panel: Configuration + Cart ── */}
          <div className="w-1/2 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {selectedSolution ? (
              <>
                {/* Selected Solution Banner */}
                <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <p className="text-xs font-medium text-green-700">Solution Library Reference</p>
                  <p className="text-sm font-semibold text-black mt-0.5">{selectedSolution.solutionName}</p>
                  <p className="text-xs text-green-700 mt-0.5">{selectedSolution.sector} — {selectedSolution.cluster}</p>
                  {selectedSolution.effectivenessTCO2ePerUnit != null ? (
                    <p className="text-xs text-green-600 mt-1">
                      Impact factor: {selectedSolution.effectivenessTCO2ePerUnit.toLocaleString()} {selectedSolution.effectivenessUnit || "tCO₂e/yr"} per {selectedSolution.adoptionUnit || "unit"}
                    </p>
                  ) : (
                    <p className="text-xs text-amber-600 mt-1 font-medium">
                      High uncertainty — no verified per-unit effectiveness in the source dataset.
                    </p>
                  )}
                </div>

                {/* Adoption Mode Toggle */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Adoption Mode</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAdoptionMode("pct_of_baseline")}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        adoptionMode === "pct_of_baseline"
                          ? "border-[#0B8F72] bg-green-50 text-[#0B8F72]"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      % of Baseline
                    </button>
                    <button
                      onClick={() => setAdoptionMode("unit_count")}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        adoptionMode === "unit_count"
                          ? "border-[#0B8F72] bg-green-50 text-[#0B8F72]"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      Unit Count
                    </button>
                  </div>
                </div>

                {/* Adoption Configuration */}
                {adoptionMode === "pct_of_baseline" ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Target Scope</label>
                      <select
                        value={scope}
                        onChange={(e) => setScope(e.target.value as "scope1" | "scope2" | "scope3")}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#0B8F72]/30 focus:border-[#0B8F72]"
                      >
                        {SCOPES.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Adoption: {adoptionPct}% of {scope.replace("scope", "Scope ")} ({baselineValue.toFixed(2)} tCO₂e)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="100"
                        value={adoptionPct}
                        onChange={(e) => setAdoptionPct(Number(e.target.value))}
                        className="w-full h-2 accent-[#0B8F72] rounded-full appearance-none cursor-pointer bg-gray-200"
                      />
                      <div className="flex justify-between text-xs text-gray-400 mt-1">
                        <span>1%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Adoption Units {selectedSolution.adoptionUnit && selectedSolution.adoptionUnit !== "—" ? `(${selectedSolution.adoptionUnit})` : ""}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={adoptionUnits || ""}
                      onChange={(e) => setAdoptionUnits(Number(e.target.value))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#0B8F72]/30 focus:border-[#0B8F72]"
                      placeholder="e.g. 500"
                    />
                  </div>
                )}

                {/* Preview + Add to Scenario */}
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 font-medium">Expected Annual Reduction</p>
                      {adoptionMode === "unit_count" && selectedSolution.effectivenessTCO2ePerUnit == null ? (
                        <p className="text-sm font-medium text-amber-600 mt-1">
                          Reduction cannot currently be estimated — no per-unit effectiveness data available
                        </p>
                      ) : (
                        <>
                          <p className="text-2xl font-bold text-[#007a5a] mt-0.5">
                            {previewReduction.toFixed(2)} <span className="text-sm font-normal text-gray-500">tCO₂e/yr</span>
                          </p>
                          {adoptionMode === "pct_of_baseline" && baselineValue > 0 && (
                            <p className="text-xs text-gray-400 mt-1">
                              {adoptionPct}% of {scope.replace("scope", "Scope ")} ({baselineValue.toFixed(2)} tCO₂e)
                            </p>
                          )}
                          {adoptionMode === "unit_count" && selectedSolution.effectivenessTCO2ePerUnit != null && (
                            <p className="text-xs text-gray-400 mt-1">
                              {adoptionUnits} × {selectedSolution.effectivenessTCO2ePerUnit.toLocaleString()} tCO₂e/yr
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    <button
                      onClick={handleAddToScenario}
                      disabled={previewReduction <= 0}
                      className="shrink-0 rounded-lg bg-[#0B8F72] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B8F72]/90 disabled:opacity-50 transition-colors"
                    >
                      <Plus size={16} className="inline mr-1" />
                      Add to Scenario
                    </button>
                  </div>
                  {duplicateWarning && (
                    <p className="text-xs text-amber-600 mt-2">{duplicateWarning}</p>
                  )}
                </div>
              </>
            ) : (
              /* Empty State */
              <div className="flex flex-col items-center justify-center py-16 text-center px-8">
                <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center mb-4">
                  <FlaskConical size={32} className="text-gray-300" />
                </div>
                <p className="text-sm font-medium text-gray-500">No solution selected</p>
                <p className="text-xs text-gray-400 mt-2 max-w-xs leading-relaxed">
                  Browse the Solutions Library on the left, select a solution, then configure adoption and add it to your scenario.
                </p>
              </div>
            )}

            {/* Scenario Cart */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-[#0F2F4A]">Scenario Cart</h3>
                {scenario.length > 0 && (
                  <span className="text-xs bg-[#0B8F72] text-white rounded-full px-2 py-0.5 font-medium">{scenario.length}</span>
                )}
              </div>
              {scenario.length === 0 ? (
                <p className="text-sm text-gray-400 py-4 text-center border border-dashed border-gray-200 rounded-lg">
                  No solutions added yet
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {scenario.map((item, i) => (
                    <div key={i} className="flex items-start justify-between rounded-lg border border-gray-200 p-3 gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-black truncate">{item.solution.solutionName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.adoptionMode === "pct_of_baseline"
                            ? `${item.adoptionPct}% of ${item.scope.replace("scope", "Scope ")}`
                            : `${item.adoptionUnits} ${item.solution.adoptionUnit || "units"}`}
                        </p>
                        <p className="text-xs font-semibold text-green-700 mt-0.5">{item.annualReductionTCO2e.toFixed(2)} tCO₂e/yr</p>
                      </div>
                      <button
                        onClick={() => handleRemoveScenarioItem(i)}
                        className="shrink-0 p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Total Impact Banner */}
            {scenario.length > 0 && (
              <div className="rounded-xl bg-[#0F2F4A] p-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-300">Total Scenario Impact</p>
                    <p className="text-xl font-bold mt-0.5">
                      {totalScenarioReduction.toFixed(2)} <span className="text-sm font-normal text-gray-300">tCO₂e/yr</span>
                    </p>
                  </div>
                  <p className="text-xs text-gray-300 text-right">{scenario.length} solution{scenario.length > 1 ? "s" : ""}</p>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
