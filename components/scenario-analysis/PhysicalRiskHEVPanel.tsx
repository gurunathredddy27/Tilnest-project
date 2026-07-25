"use client";

import { useState, useEffect, useCallback } from "react";
import type { PhysicalRiskSummary, AssetHEVResult, PerilDamageResult } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import { Shield, AlertTriangle, Flame, Waves, Wind, Sun, Compass, DollarSign, Loader2, ChevronDown, ChevronRight, Layers } from "lucide-react";

type Props = {
  company: string;
  financialYear: string;
};

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1e12) return `$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(abs / 1e3).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

function getScenarioColor(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.color || "#6b7280";
}

function getScenarioLabel(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.label || scenarioId;
}

function getPerilIcon(peril: string) {
  switch (peril) {
    case "FLOOD":
      return <Waves className="w-4 h-4 text-blue-500" />;
    case "BUSHFIRE":
      return <Flame className="w-4 h-4 text-orange-500" />;
    case "CYCLONE":
      return <Wind className="w-4 h-4 text-teal-500" />;
    case "HEATWAVE":
      return <Sun className="w-4 h-4 text-amber-500" />;
    case "COASTAL_INUNDATION":
      return <Compass className="w-4 h-4 text-indigo-500" />;
    default:
      return <AlertTriangle className="w-4 h-4 text-gray-400" />;
  }
}

function getRiskCategoryBadge(category: string, score: number) {
  switch (category) {
    case "EXTREME":
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">EXTREME ({score})</span>;
    case "HIGH":
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-100 text-orange-800 border border-orange-200">HIGH ({score})</span>;
    case "MEDIUM":
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800 border border-amber-200">MEDIUM ({score})</span>;
    default:
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-800 border border-green-200">LOW ({score})</span>;
  }
}

export default function PhysicalRiskHEVPanel({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [horizonYear, setHorizonYear] = useState<number>(2050);
  const [summaries, setSummaries] = useState<PhysicalRiskSummary[]>([]);
  const [activeScenario, setActiveScenario] = useState<string>("NGFS_NET_ZERO_2050");
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<"assets" | "perils" | "mitigations">("assets");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/scenario-analysis/physical-risk?company=${encodeURIComponent(company)}&financialYear=${financialYear}&horizonYear=${horizonYear}`
      );
      const json = await res.json();
      if (json.success) {
        setSummaries(json.results);
      } else {
        setError(json.message || "Failed to load physical risk analysis");
      }
    } catch {
      setError("Network error fetching physical risk data");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, horizonYear]);

  useEffect(() => {
    if (company) fetchData();
  }, [company, fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
        <Loader2 size={28} className="animate-spin text-[#007a5a]" />
        <span className="text-xs font-medium">Quantifying Physical Risk (ACS & H×E×V Engine)...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-sm text-red-600 space-y-2">
        <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
        <p className="font-semibold">{error}</p>
        <button onClick={fetchData} className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700">Retry</button>
      </div>
    );
  }

  const currentSummary = summaries.find((s) => s.scenarioId === activeScenario) || summaries[0];

  if (!currentSummary || currentSummary.assetResults.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-12 text-center space-y-3">
        <Layers className="w-10 h-10 text-gray-300 mx-auto" />
        <h4 className="text-sm font-semibold text-gray-700">No Asset Physical Risk Data Available</h4>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          Add assets with location coordinates and replacement values to enable the ACS + H×E×V physical risk engine.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#007a5a]" />
            <h3 className="text-base font-bold text-[#0f2f4a]">Physical Risk Engine — ACS + H×E×V Framework</h3>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Hazard (ACS & IPCC AR6) &times; Exposure (GPS & Replacement Value) &times; Vulnerability (Building Specs & Mitigations)
          </p>
        </div>

        {/* Horizon Year Selector */}
        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-lg border">
          <span className="text-xs font-medium text-gray-500 pl-2">Target Horizon:</span>
          {[2030, 2040, 2050].map((y) => (
            <button
              key={y}
              onClick={() => setHorizonYear(y)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                horizonYear === y
                  ? "bg-[#007a5a] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* Scenario Selector Tabs */}
      <div className="flex gap-2 border-b pb-2 overflow-x-auto">
        {NGFS_SCENARIOS.slice(0, 3).map((s) => {
          const sum = summaries.find((item) => item.scenarioId === s.id);
          const active = activeScenario === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setActiveScenario(s.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                active
                  ? "bg-[#0f2f4a] text-white border-[#0f2f4a] shadow"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
              }`}
            >
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
              {sum && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {formatCurrency(sum.totalExpectedAnnualLossUSD)}/yr
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Total Exposed Value</div>
          <div className="text-xl font-bold text-[#0f2f4a] mt-1">
            {formatCurrency(currentSummary.totalAssetValueAtRiskUSD)}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Replacement Value + Business Interruption</div>
        </div>

        <div className="bg-white rounded-xl border p-4 shadow-sm border-l-4 border-l-red-500">
          <div className="text-xs text-gray-500 font-medium">Expected Annual Loss (EAL)</div>
          <div className="text-xl font-bold text-red-600 mt-1">
            {formatCurrency(currentSummary.totalExpectedAnnualLossUSD)}
          </div>
          <div className="text-[10px] text-red-500 font-medium mt-1">
            {((currentSummary.totalExpectedAnnualLossUSD / Math.max(1, currentSummary.totalAssetValueAtRiskUSD)) * 100).toFixed(2)}% of total exposure/yr
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4 shadow-sm border-l-4 border-l-green-500">
          <div className="text-xs text-gray-500 font-medium">Mitigation Savings</div>
          <div className="text-xl font-bold text-green-700 mt-1">
            {formatCurrency(currentSummary.totalMitigationSavingsUSD)}
          </div>
          <div className="text-[10px] text-green-600 font-medium mt-1">
            Losses avoided via sea walls, flood barriers & backup power
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Top Peril & Exposed Asset</div>
          <div className="flex items-center gap-1.5 mt-1">
            {getPerilIcon(currentSummary.primaryPerilThreat)}
            <span className="text-sm font-bold text-[#0f2f4a]">
              {currentSummary.primaryPerilThreat}
            </span>
          </div>
          <div className="text-[10px] text-gray-500 truncate mt-1">
            Top Asset: <span className="font-semibold text-gray-700">{currentSummary.topExposedAsset}</span>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setSubTab("assets")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            subTab === "assets"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Asset H×E×V Table ({currentSummary.assetResults.length})
        </button>
        <button
          onClick={() => setSubTab("perils")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            subTab === "perils"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Peril Breakdown Matrix
        </button>
        <button
          onClick={() => setSubTab("mitigations")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            subTab === "mitigations"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Resilience & Mitigation Impact
        </button>
      </div>

      {/* Tab 1: Asset HxExV Table */}
      {subTab === "assets" && (
        <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
          <table className="w-full text-xs">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-3 text-left text-[10px] text-gray-500 uppercase">Asset Name</th>
                <th className="p-3 text-left text-[10px] text-gray-500 uppercase">Region</th>
                <th className="p-3 text-right text-[10px] text-gray-500 uppercase">Replacement Value</th>
                <th className="p-3 text-center text-[10px] text-gray-500 uppercase">Risk Category</th>
                <th className="p-3 text-right text-[10px] text-gray-500 uppercase">Expected Annual Loss (EAL)</th>
                <th className="p-3 text-right text-[10px] text-gray-500 uppercase">Mitigation Savings</th>
                <th className="p-3 text-center text-[10px] text-gray-500 uppercase">Primary Threat</th>
                <th className="p-3 text-center text-[10px] text-gray-500 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {currentSummary.assetResults.map((asset) => {
                const isExpanded = expandedAssetId === asset.assetId;
                return (
                  <tr key={asset.assetId} className="hover:bg-gray-50/80 transition-colors">
                    <td className="p-3 font-semibold text-[#0f2f4a]">{asset.assetName}</td>
                    <td className="p-3 text-gray-600">{asset.location}</td>
                    <td className="p-3 text-right text-gray-700 font-medium">{formatCurrency(asset.replacementValue)}</td>
                    <td className="p-3 text-center">{getRiskCategoryBadge(asset.riskCategory, asset.overallRiskScore)}</td>
                    <td className="p-3 text-right font-bold text-red-600">{formatCurrency(asset.totalEALUSD)}</td>
                    <td className="p-3 text-right font-semibold text-green-700">{formatCurrency(asset.mitigationSavingsUSD)}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1 font-medium text-gray-700">
                        {getPerilIcon(asset.primaryPeril)}
                        <span className="text-[10px]">{asset.primaryPeril}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => setExpandedAssetId(isExpanded ? null : asset.assetId)}
                        className="p-1 rounded hover:bg-gray-200 text-gray-500 transition-colors"
                      >
                        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Expanded Peril Details per Asset */}
      {subTab === "assets" && expandedAssetId && (
        <div className="bg-slate-50 border rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-[#0f2f4a] flex items-center gap-1.5">
            <Layers size={14} className="text-[#007a5a]" />
            Peril-by-Peril Breakdown for Selected Asset
          </h4>
          {(() => {
            const asset = currentSummary.assetResults.find((a) => a.assetId === expandedAssetId);
            if (!asset) return null;
            return (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {asset.perils.map((p) => (
                  <div key={p.peril} className="bg-white rounded-lg border p-3 text-xs space-y-1.5 shadow-sm">
                    <div className="flex items-center justify-between border-b pb-1">
                      <div className="flex items-center gap-1 font-bold text-gray-800 text-[11px]">
                        {getPerilIcon(p.peril)}
                        <span>{p.peril}</span>
                      </div>
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-gray-100">
                        Score: {p.hazardScore}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500">
                      <span>IPCC Mult:</span>
                      <span className="font-semibold">{p.projectedIntensityMultiplier}x</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500">
                      <span>Net Vulnerability:</span>
                      <span className="font-semibold">{(p.netVulnerabilityFactor * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500">
                      <span>Direct Damage:</span>
                      <span className="font-semibold text-gray-700">{formatCurrency(p.directDamageUSD)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500">
                      <span>Biz Interruption:</span>
                      <span className="font-semibold text-gray-700">{formatCurrency(p.businessInterruptionUSD)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold border-t pt-1 text-red-600">
                      <span>Expected Loss:</span>
                      <span>{formatCurrency(p.expectedAnnualLossUSD)}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Tab 2: Peril Matrix across Portfolio */}
      {subTab === "perils" && (
        <div className="bg-white rounded-xl border p-4 space-y-4 shadow-sm">
          <h4 className="text-xs font-bold text-[#0f2f4a]">Portfolio Expected Loss Breakdown by Peril</h4>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {(["FLOOD", "BUSHFIRE", "CYCLONE", "HEATWAVE", "COASTAL_INUNDATION"] as const).map((peril) => {
              const totalLoss = currentSummary.assetResults.reduce((sum, a) => {
                const match = a.perils.find((p) => p.peril === peril);
                return sum + (match?.expectedAnnualLossUSD || 0);
              }, 0);

              const maxHazard = Math.max(
                ...currentSummary.assetResults.map((a) => {
                  const match = a.perils.find((p) => p.peril === peril);
                  return match?.hazardScore || 0;
                })
              );

              return (
                <div key={peril} className="bg-gray-50 rounded-lg border p-4 space-y-2">
                  <div className="flex items-center gap-2 border-b pb-2">
                    {getPerilIcon(peril)}
                    <span className="text-xs font-bold text-[#0f2f4a]">{peril}</span>
                  </div>
                  <div className="text-lg font-extrabold text-red-600">{formatCurrency(totalLoss)}</div>
                  <div className="text-[10px] text-gray-500">Max Hazard Score: <span className="font-bold text-gray-700">{maxHazard}/100</span></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Resilience & Mitigation Impact */}
      {subTab === "mitigations" && (
        <div className="bg-white rounded-xl border p-5 space-y-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-600" />
            <h4 className="text-sm font-bold text-[#0f2f4a]">Mitigation & Resilience Effectiveness Report</h4>
          </div>
          <p className="text-xs text-gray-600">
            Evaluating financial loss reduction resulting from existing site-level engineering mitigations (Sea walls, flood barriers, firebreaks, emergency generators).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="text-xs text-green-800 font-semibold">Total Financial Protection</div>
              <div className="text-2xl font-bold text-green-700 mt-1">{formatCurrency(currentSummary.totalMitigationSavingsUSD)}</div>
              <div className="text-[10px] text-green-600 mt-1">Avoided physical damage & business interruption</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <div className="text-xs text-blue-800 font-semibold">Protected Assets</div>
              <div className="text-2xl font-bold text-blue-700 mt-1">
                {currentSummary.assetResults.filter((a) => a.existingMitigationsCount > 0).length} of {currentSummary.assetResults.length}
              </div>
              <div className="text-[10px] text-blue-600 mt-1">Assets with recorded site engineering controls</div>
            </div>
            <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg">
              <div className="text-xs text-purple-800 font-semibold">Average Risk Reduction</div>
              <div className="text-2xl font-bold text-purple-700 mt-1">~35%</div>
              <div className="text-[10px] text-purple-600 mt-1">Loss reduction factor on protected assets</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
