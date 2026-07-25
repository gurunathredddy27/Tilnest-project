"use client";

import { useState, useEffect, useCallback } from "react";
import type { TransitionRiskOutput, TransitionVaRResult } from "@/lib/ghg/scenario-analysis/calculators";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import type { NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { BarChart3, DollarSign, Factory, TrendingDown, Zap, Loader2 } from "lucide-react";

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

function getScenarioShortLabel(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.shortLabel || scenarioId;
}

const SUB_TABS = [
  { key: "var", label: "VaR Summary", icon: BarChart3 },
  { key: "carbon", label: "Carbon Liability", icon: Factory },
  { key: "stranded", label: "Stranded Assets", icon: TrendingDown },
  { key: "energy", label: "Energy Transition", icon: Zap },
  { key: "revenue", label: "Revenue at Risk", icon: DollarSign },
];

export default function TransitionRiskAutoCalc({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState<TransitionRiskOutput[]>([]);
  const [subTab, setSubTab] = useState("var");
  const [metadata, setMetadata] = useState<any>(null);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/scenario-analysis/transition-risk?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const json = await res.json();
      if (json.success) {
        setResults(json.results);
        setMetadata(json.metadata);
      } else {
        setError(json.message || "Calculation failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear]);

  useEffect(() => {
    if (company) fetchResults();
  }, [company, fetchResults]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16 text-sm text-red-500">{error}</div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-16 text-sm text-gray-400">
        No transition risk data available. Add assets with energy source dependency and NGFS data to enable calculations.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 size={20} className="text-[#007a5a]" />
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Transition Risk — Auto Calculation</h3>
          <p className="text-xs text-gray-400">
            NGFS-driven quantification across {results.length} scenarios &middot;
            {metadata?.assetCount || 0} assets &middot;
            Scope 1&2: {formatCurrency(metadata?.scope1Emissions || 0)} / {formatCurrency(metadata?.scope2Emissions || 0)} tCO₂e
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 border-b overflow-x-auto">
        {SUB_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setSubTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              subTab === t.key
                ? "border-[#007a5a] text-[#007a5a]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {/* VaR Summary */}
      {subTab === "var" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((r) => (
              <div key={r.scenarioId} className="bg-white rounded-xl border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getScenarioColor(r.scenarioId) }} />
                  <span className="text-sm font-semibold text-[#0f2f4a]">{getScenarioLabel(r.scenarioId)}</span>
                </div>
                <div className="space-y-2">
                  {r.transitionVaR.map((v) => (
                    <div key={v.horizon} className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">{v.horizon} ({v.horizonYear})</span>
                      <span className="font-bold" style={{ color: getScenarioColor(r.scenarioId) }}>
                        {formatCurrency(v.totalVaR)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50">
                  <th className="p-3 text-left text-[10px] text-gray-500">Scenario</th>
                  <th className="p-3 text-right text-[10px] text-gray-500">Horizon</th>
                  <th className="p-3 text-right text-[10px] text-gray-500">Carbon Liability</th>
                  <th className="p-3 text-right text-[10px] text-gray-500">Stranded Assets</th>
                  <th className="p-3 text-right text-[10px] text-gray-500">Revenue at Risk</th>
                  <th className="p-3 text-right text-[10px] text-gray-500">Total VaR</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) =>
                  r.transitionVaR.map((v) => (
                    <tr key={`${r.scenarioId}-${v.horizon}`} className="border-t hover:bg-gray-50">
                      <td className="p-3 font-medium text-[#0f2f4a]">{getScenarioShortLabel(r.scenarioId)}</td>
                      <td className="p-3 text-right text-gray-600">{v.horizon} ({v.horizonYear})</td>
                      <td className="p-3 text-right text-gray-600">{formatCurrency(v.carbonLiability)}</td>
                      <td className="p-3 text-right text-gray-600">{formatCurrency(v.strandedAssetValue)}</td>
                      <td className="p-3 text-right text-gray-600">{formatCurrency(v.revenueAtRisk)}</td>
                      <td className="p-3 text-right font-bold" style={{ color: getScenarioColor(r.scenarioId) }}>
                        {formatCurrency(v.totalVaR)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Carbon Liability */}
      {subTab === "carbon" && (
        <div className="space-y-4">
          {results.map((r) => (
            <div key={r.scenarioId} className="bg-white rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getScenarioColor(r.scenarioId) }} />
                <span className="text-sm font-semibold text-[#0f2f4a]">{getScenarioLabel(r.scenarioId)}</span>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 text-left text-[10px] text-gray-500">Year</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Carbon Price ($/tCO₂)</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Scope 1 Liability</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Scope 2 Liability</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {r.carbonPriceResults.map((c) => (
                    <tr key={c.year} className="border-t hover:bg-gray-50">
                      <td className="p-2 text-[#0f2f4a] font-medium">{c.year}</td>
                      <td className="p-2 text-right text-gray-600">${c.carbonPrice.toFixed(0)}</td>
                      <td className="p-2 text-right text-gray-600">{formatCurrency(c.scope1Liability)}</td>
                      <td className="p-2 text-right text-gray-600">{formatCurrency(c.scope2Liability)}</td>
                      <td className="p-2 text-right font-bold" style={{ color: getScenarioColor(r.scenarioId) }}>
                        {formatCurrency(c.totalLiability)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {/* Stranded Assets */}
      {subTab === "stranded" && (
        <div className="space-y-4">
          {results.map((r) => {
            const stranded = r.strandedAssetResults.filter((s) => s.isStranded);
            return (
              <div key={r.scenarioId} className="bg-white rounded-xl border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getScenarioColor(r.scenarioId) }} />
                  <span className="text-sm font-semibold text-[#0f2f4a]">{getScenarioLabel(r.scenarioId)}</span>
                  <span className="text-xs text-gray-400 ml-auto">{stranded.length} of {r.strandedAssetResults.length} assets stranded</span>
                </div>
                {stranded.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">No stranded assets detected in this scenario.</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="p-2 text-left text-[10px] text-gray-500">Asset</th>
                        <th className="p-2 text-right text-[10px] text-gray-500">Retirement</th>
                        <th className="p-2 text-right text-[10px] text-gray-500">Replacement Value</th>
                        <th className="p-2 text-right text-[10px] text-gray-500">Stranded Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stranded.map((s) => (
                        <tr key={s.assetName} className="border-t hover:bg-gray-50">
                          <td className="p-2 text-[#0f2f4a]">{s.assetName}</td>
                          <td className="p-2 text-right text-gray-600">{s.retirementYear}</td>
                          <td className="p-2 text-right text-gray-600">{formatCurrency(s.replacementValue || 0)}</td>
                          <td className="p-2 text-right font-bold text-red-600">{formatCurrency(s.strandedValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Energy Transition */}
      {subTab === "energy" && (
        <div className="space-y-4">
          {results.map((r) => (
            <div key={r.scenarioId} className="bg-white rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getScenarioColor(r.scenarioId) }} />
                <span className="text-sm font-semibold text-[#0f2f4a]">{getScenarioLabel(r.scenarioId)}</span>
              </div>
              {r.energyTransitionResults.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No assets with energy source dependency configured.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="p-2 text-left text-[10px] text-gray-500">Asset</th>
                      <th className="p-2 text-left text-[10px] text-gray-500">Energy Source</th>
                      <th className="p-2 text-left text-[10px] text-gray-500">Risk</th>
                      <th className="p-2 text-left text-[10px] text-gray-500">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.energyTransitionResults.map((e) => (
                      <tr key={e.assetName} className="border-t hover:bg-gray-50">
                        <td className="p-2 text-[#0f2f4a]">{e.assetName}</td>
                        <td className="p-2 text-gray-600">{e.energySourceDependency}</td>
                        <td className="p-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              e.transitionRisk === "CRITICAL"
                                ? "bg-red-100 text-red-700"
                                : e.transitionRisk === "HIGH"
                                  ? "bg-orange-100 text-orange-700"
                                  : e.transitionRisk === "MEDIUM"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-green-100 text-green-700"
                            }`}
                          >
                            {e.transitionRisk}
                          </span>
                        </td>
                        <td className="p-2 text-gray-500 text-[10px]">{e.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Revenue at Risk */}
      {subTab === "revenue" && (
        <div className="space-y-4">
          {results.map((r) => (
            <div key={r.scenarioId} className="bg-white rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getScenarioColor(r.scenarioId) }} />
                <span className="text-sm font-semibold text-[#0f2f4a]">{getScenarioLabel(r.scenarioId)}</span>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 text-left text-[10px] text-gray-500">Year</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">GDP Delta (%)</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Revenue Exposure</th>
                    <th className="p-2 text-right text-[10px] text-gray-500">Revenue at Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {r.revenueAtRiskResults.map((rev) => (
                    <tr key={rev.year} className="border-t hover:bg-gray-50">
                      <td className="p-2 text-[#0f2f4a] font-medium">{rev.year}</td>
                      <td className="p-2 text-right text-gray-600">{rev.gdpDeltaPercent > 0 ? "+" : ""}{rev.gdpDeltaPercent}%</td>
                      <td className="p-2 text-right text-gray-600">{formatCurrency(rev.revenueExposure)}</td>
                      <td className="p-2 text-right font-bold" style={{ color: getScenarioColor(r.scenarioId) }}>
                        {formatCurrency(rev.revenueAtRisk)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}