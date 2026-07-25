"use client";

import { useState, useEffect, useCallback } from "react";
import type { ClimateVaROutput } from "@/lib/ghg/scenario-analysis/calculators/financial-metrics-types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import { BarChart3, AlertTriangle, TrendingUp, Loader2, Layers } from "lucide-react";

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

function getScenarioLabel(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.label || scenarioId;
}

function getScenarioColor(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.color || "#6b7280";
}

function getHorizonLabel(horizon: string): string {
  switch (horizon) {
    case "SHORT": return "2030 (Short)";
    case "MEDIUM": return "2040 (Medium)";
    case "LONG": return "2050 (Long)";
    default: return horizon;
  }
}

const COMPONENT_COLORS = {
  carbonLiability: "#ef4444",
  strandedAssetLoss: "#f97316",
  revenueAtRisk: "#eab308",
  physicalEAL: "#3b82f6",
};

const COMPONENT_LABELS = {
  carbonLiability: "Carbon Liability",
  strandedAssetLoss: "Stranded Assets",
  revenueAtRisk: "Revenue at Risk",
  physicalEAL: "Physical EAL",
};

export default function ClimateVaRDashboard({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cvaR, setCvaR] = useState<ClimateVaROutput | null>(null);
  const [activeHorizon, setActiveHorizon] = useState<string>("LONG");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/scenario-analysis/climate-var?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const json = await res.json();
      if (json.success) {
        setCvaR(json.cvaR);
      } else {
        setError(json.message || "Failed to load Climate VaR");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear]);

  useEffect(() => {
    if (company) fetchData();
  }, [company, fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <AlertTriangle size={24} className="text-red-400" />
        <p className="text-sm text-red-600">{error}</p>
        <button onClick={fetchData} className="text-xs text-blue-600 underline">Retry</button>
      </div>
    );
  }

  if (!cvaR) return null;

  const filteredResults = cvaR.results.filter((r) => r.horizon === activeHorizon);
  const maxTotal = Math.max(...filteredResults.map((r) => r.totalClimateVaR), 1);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <BarChart3 size={18} className="text-indigo-600" />
        <h3 className="text-sm font-semibold text-gray-900">Climate Value-at-Risk (CVaR)</h3>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Worst Scenario</div>
          <div className="text-sm font-bold text-gray-900 mt-1" style={{ color: getScenarioColor(cvaR.worstScenario) }}>
            {getScenarioLabel(cvaR.worstScenario)}
          </div>
        </div>
        {(["SHORT", "MEDIUM", "LONG"] as const).map((h) => (
          <div key={h} className="bg-white border border-gray-200 rounded-lg p-3">
            <div className="text-[10px] font-medium text-gray-500 uppercase">{getHorizonLabel(h)} CVaR</div>
            <div className="text-lg font-bold text-gray-900 mt-1">
              {formatCurrency(cvaR.weightedByHorizon[h] ?? 0)}
            </div>
            <div className="text-[10px] text-gray-500 mt-0.5">Scenario-weighted</div>
          </div>
        ))}
      </div>

      {/* Horizon Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {(["SHORT", "MEDIUM", "LONG"] as const).map((h) => (
          <button
            key={h}
            onClick={() => setActiveHorizon(h)}
            className={`flex items-center gap-1 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
              activeHorizon === h
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Layers size={12} />
            {getHorizonLabel(h)}
          </button>
        ))}
      </div>

      {/* Stacked Bar Chart */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h4 className="text-xs font-semibold text-gray-700 mb-4">
          CVaR Breakdown by Scenario — {getHorizonLabel(activeHorizon)}
        </h4>
        <div className="space-y-4">
          {filteredResults
            .sort((a, b) => b.totalClimateVaR - a.totalClimateVaR)
            .map((r) => (
              <div key={r.scenarioId} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium" style={{ color: getScenarioColor(r.scenarioId) }}>
                    {getScenarioLabel(r.scenarioId)}
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-gray-700">
                    {formatCurrency(r.totalClimateVaR)}
                  </span>
                </div>
                <div className="flex h-5 rounded overflow-hidden bg-gray-100">
                  {(["carbonLiability", "strandedAssetLoss", "revenueAtRisk", "physicalEAL"] as const).map((key) => {
                    const val = r[key];
                    const pct = maxTotal > 0 ? (val / maxTotal) * 100 : 0;
                    return pct > 0 ? (
                      <div
                        key={key}
                        className="h-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: COMPONENT_COLORS[key],
                        }}
                        title={`${COMPONENT_LABELS[key]}: ${formatCurrency(val)}`}
                      />
                    ) : null;
                  })}
                </div>
              </div>
            ))}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-gray-100">
          {(["carbonLiability", "strandedAssetLoss", "revenueAtRisk", "physicalEAL"] as const).map((key) => (
            <div key={key} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: COMPONENT_COLORS[key] }} />
              <span className="text-[10px] text-gray-600">{COMPONENT_LABELS[key]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-[10px]">
          <thead className="bg-gray-50">
            <tr className="text-gray-500 uppercase">
              <th className="text-left py-2 px-3">Scenario</th>
              <th className="text-center py-2 px-2">Horizon</th>
              <th className="text-right py-2 px-2">Carbon</th>
              <th className="text-right py-2 px-2">Stranded</th>
              <th className="text-right py-2 px-2">Revenue</th>
              <th className="text-right py-2 px-2">Phys EAL</th>
              <th className="text-right py-2 px-2 font-semibold">Total CVaR</th>
            </tr>
          </thead>
          <tbody>
            {cvaR.results.map((r, i) => (
              <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="py-2 px-3 font-medium truncate max-w-[120px]" style={{ color: getScenarioColor(r.scenarioId) }}>
                  {getScenarioLabel(r.scenarioId)}
                </td>
                <td className="py-2 px-2 text-center text-gray-600">{getHorizonLabel(r.horizon)}</td>
                <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.carbonLiability)}</td>
                <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.strandedAssetLoss)}</td>
                <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.revenueAtRisk)}</td>
                <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.physicalEAL)}</td>
                <td className="py-2 px-2 text-right font-mono font-semibold text-gray-900">{formatCurrency(r.totalClimateVaR)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Scenario-Weighted Summary */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="text-xs font-semibold text-gray-700 mb-3">Scenario-Weighted CVaR by Horizon</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(["SHORT", "MEDIUM", "LONG"] as const).map((h) => (
            <div key={h} className="text-center">
              <div className="text-[10px] text-gray-500 uppercase">{getHorizonLabel(h)}</div>
              <div className="text-lg font-bold text-gray-900 mt-1">
                {formatCurrency(cvaR.weightedByHorizon[h] ?? 0)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
