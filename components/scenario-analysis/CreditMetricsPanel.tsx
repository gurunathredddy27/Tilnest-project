"use client";

import { useState, useEffect, useCallback } from "react";
import type { FinancialMetricsOutput } from "@/lib/ghg/scenario-analysis/calculators/financial-metrics-types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import { CreditCard, AlertTriangle, DollarSign, Loader2, Settings, Shield, BarChart3 } from "lucide-react";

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

function formatPercent(val: number): string {
  return `${(val * 100).toFixed(2)}%`;
}

function getScenarioLabel(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.label || scenarioId;
}

function getScenarioColor(scenarioId: string): string {
  return NGFS_SCENARIOS.find((s) => s.id === scenarioId)?.color || "#6b7280";
}

function getDSCRBadge(level: string) {
  switch (level) {
    case "DEFAULT_RISK":
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">DEFAULT RISK</span>;
    case "WARNING":
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">WARNING</span>;
    default:
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-800 border border-green-200">SAFE</span>;
  }
}

function getHorizonLabel(horizon: string): string {
  switch (horizon) {
    case "SHORT": return "2030 (Short)";
    case "MEDIUM": return "2040 (Medium)";
    case "LONG": return "2050 (Long)";
    default: return horizon;
  }
}

const SUB_TABS = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "ebitda", label: "EBITDA Impact", icon: DollarSign },
  { key: "dscr", label: "DSCR", icon: Shield },
  { key: "pd", label: "Probability of Default", icon: AlertTriangle },
  { key: "ecl", label: "Expected Credit Loss", icon: CreditCard },
];

export default function CreditMetricsPanel({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [metrics, setMetrics] = useState<FinancialMetricsOutput | null>(null);
  const [subTab, setSubTab] = useState("overview");
  const [showSettings, setShowSettings] = useState(false);

  const [params, setParams] = useState({
    baselineEBITDA: 10000000,
    totalDebt: 5000000,
    annualDebtService: 800000,
    baselineRevenue: 25000000,
    lgd: 0.45,
  });

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/scenario-analysis/financial-metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          financialYear,
          ...params,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setMetrics(json.metrics);
      } else {
        setError(json.message || "Failed to calculate financial metrics");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, params]);

  useEffect(() => {
    if (company) fetchMetrics();
  }, [company, fetchMetrics]);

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
        <button onClick={fetchMetrics} className="text-xs text-blue-600 underline">Retry</button>
      </div>
    );
  }

  if (!metrics) return null;

  const worstDSCR = metrics.worstCaseDSCR;
  const maxPD = metrics.maxPD;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CreditCard size={18} className="text-indigo-600" />
          <h3 className="text-sm font-semibold text-gray-900">Financial Metrics & Credit Impact</h3>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
        >
          <Settings size={12} />
          Parameters
        </button>
      </div>

      {/* Parameter Inputs */}
      {showSettings && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Baseline EBITDA (USD)</span>
              <input
                type="number"
                value={params.baselineEBITDA}
                onChange={(e) => setParams({ ...params, baselineEBITDA: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Total Debt (USD)</span>
              <input
                type="number"
                value={params.totalDebt}
                onChange={(e) => setParams({ ...params, totalDebt: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Annual Debt Service</span>
              <input
                type="number"
                value={params.annualDebtService}
                onChange={(e) => setParams({ ...params, annualDebtService: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Baseline Revenue</span>
              <input
                type="number"
                value={params.baselineRevenue}
                onChange={(e) => setParams({ ...params, baselineRevenue: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">LGD (%)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={params.lgd}
                onChange={(e) => setParams({ ...params, lgd: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
          </div>
          <button
            onClick={fetchMetrics}
            className="mt-3 px-3 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700"
          >
            Recalculate
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Worst DSCR</div>
          <div className="text-lg font-bold text-gray-900 mt-1">
            {worstDSCR ? worstDSCR.adjustedDSCR.toFixed(2) : "N/A"}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {worstDSCR ? `${getScenarioLabel(worstDSCR.scenarioId)} · ${getHorizonLabel(worstDSCR.horizon)}` : "—"}
          </div>
          {worstDSCR && (
            <div className="mt-1">{getDSCRBadge(worstDSCR.riskLevel)}</div>
          )}
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Max PD</div>
          <div className="text-lg font-bold text-gray-900 mt-1">
            {maxPD ? formatPercent(maxPD.probabilityOfDefault) : "N/A"}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {maxPD ? `${maxPD.pdBasisPoints} bps` : "—"}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Total ECL</div>
          <div className="text-lg font-bold text-gray-900 mt-1">
            {formatCurrency(metrics.totalECL)}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">All scenarios × horizons</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">DSCR Deterioration</div>
          <div className="text-lg font-bold text-red-600 mt-1">
            {worstDSCR ? worstDSCR.deterioration.toFixed(2) : "N/A"}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {worstDSCR ? `Baseline: ${worstDSCR.baselineDSCR.toFixed(2)}` : "—"}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setSubTab(tab.key)}
              className={`flex items-center gap-1 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                subTab === tab.key
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon size={12} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {subTab === "overview" && (
        <div className="flex flex-col gap-4">
          {/* EBITDA Impact Summary */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-700 mb-3">EBITDA Impact by Scenario (2050)</h4>
            <div className="space-y-2">
              {metrics.ebitdaImpact
                .filter((e) => e.horizon === "LONG")
                .map((e) => (
                  <div key={`${e.scenarioId}-${e.horizon}`} className="flex items-center gap-3">
                    <div className="w-32 text-[10px] font-medium text-gray-600 truncate">{getScenarioLabel(e.scenarioId)}</div>
                    <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden">
                      <div
                        className="h-full bg-red-400 rounded"
                        style={{
                          width: `${Math.min(100, (e.totalEBITDAImpact / (params.baselineEBITDA || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="w-20 text-right text-[10px] font-mono text-gray-700">{formatCurrency(e.totalEBITDAImpact)}</div>
                  </div>
                ))}
            </div>
          </div>

          {/* DSCR Summary */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-700 mb-3">DSCR by Scenario & Horizon</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="text-gray-500 uppercase">
                    <th className="text-left py-1 pr-2">Scenario</th>
                    <th className="text-center py-1 px-2">2030</th>
                    <th className="text-center py-1 px-2">2040</th>
                    <th className="text-center py-1 px-2">2050</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.dscr.length > 0 && [...new Set(metrics.dscr.map((d) => d.scenarioId))].map((sid) => (
                    <tr key={sid} className="border-t border-gray-100">
                      <td className="py-1 pr-2 font-medium text-gray-700 truncate max-w-[120px]">{getScenarioLabel(sid)}</td>
                      {["SHORT", "MEDIUM", "LONG"].map((h) => {
                        const d = metrics.dscr.find((d) => d.scenarioId === sid && d.horizon === h);
                        return (
                          <td key={h} className="py-1 px-2 text-center">
                            {d ? (
                              <span className={`font-mono ${d.riskLevel === "DEFAULT_RISK" ? "text-red-600 font-bold" : d.riskLevel === "WARNING" ? "text-amber-600" : "text-gray-700"}`}>
                                {d.adjustedDSCR.toFixed(2)}
                              </span>
                            ) : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2 flex items-center gap-3 text-[10px] text-gray-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Safe ≥ 1.2</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Warning 1.0–1.2</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Default Risk &lt; 1.0</span>
            </div>
          </div>

          {/* PD & ECL Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h4 className="text-xs font-semibold text-gray-700 mb-3">Probability of Default (2050)</h4>
              <div className="space-y-2">
                {metrics.probabilityOfDefault
                  .filter((p) => p.horizon === "LONG")
                  .map((p) => (
                    <div key={`${p.scenarioId}-LONG`} className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-600 truncate max-w-[100px]">{getScenarioLabel(p.scenarioId)}</span>
                      <span className="text-[10px] font-mono text-gray-700">{formatPercent(p.probabilityOfDefault)}</span>
                    </div>
                  ))}
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h4 className="text-xs font-semibold text-gray-700 mb-3">Expected Credit Loss (2050)</h4>
              <div className="space-y-2">
                {metrics.expectedCreditLoss
                  .filter((e) => e.horizon === "LONG")
                  .map((e) => (
                    <div key={`${e.scenarioId}-LONG`} className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-600 truncate max-w-[100px]">{getScenarioLabel(e.scenarioId)}</span>
                      <span className="text-[10px] font-mono text-gray-700">{formatCurrency(e.ecl)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EBITDA Detail Tab */}
      {subTab === "ebitda" && (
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
                <th className="text-right py-2 px-2">Bus. Interr.</th>
                <th className="text-right py-2 px-2 font-semibold">Total Impact</th>
                <th className="text-right py-2 px-2">Adj. EBITDA</th>
              </tr>
            </thead>
            <tbody>
              {metrics.ebitdaImpact.map((e, i) => (
                <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 font-medium text-gray-700 truncate max-w-[100px]" style={{ color: getScenarioColor(e.scenarioId) }}>
                    {getScenarioLabel(e.scenarioId)}
                  </td>
                  <td className="py-2 px-2 text-center text-gray-600">{getHorizonLabel(e.horizon)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.carbonLiability)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.strandedAssetLoss)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.revenueAtRisk)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.physicalEAL)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.businessInterruption)}</td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-red-600">{formatCurrency(e.totalEBITDAImpact)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-700">{formatCurrency(e.adjustedEBITDA)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* DSCR Detail Tab */}
      {subTab === "dscr" && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-[10px]">
            <thead className="bg-gray-50">
              <tr className="text-gray-500 uppercase">
                <th className="text-left py-2 px-3">Scenario</th>
                <th className="text-center py-2 px-2">Horizon</th>
                <th className="text-right py-2 px-2">Baseline DSCR</th>
                <th className="text-right py-2 px-2">Adj. EBITDA</th>
                <th className="text-right py-2 px-2 font-semibold">Adj. DSCR</th>
                <th className="text-right py-2 px-2">Deterioration</th>
                <th className="text-center py-2 px-2">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {metrics.dscr.map((d, i) => (
                <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 font-medium truncate max-w-[100px]" style={{ color: getScenarioColor(d.scenarioId) }}>
                    {getScenarioLabel(d.scenarioId)}
                  </td>
                  <td className="py-2 px-2 text-center text-gray-600">{getHorizonLabel(d.horizon)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{d.baselineDSCR.toFixed(2)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(d.climateAdjustedEBITDA)}</td>
                  <td className={`py-2 px-2 text-right font-mono font-semibold ${d.riskLevel === "DEFAULT_RISK" ? "text-red-600" : d.riskLevel === "WARNING" ? "text-amber-600" : "text-gray-700"}`}>
                    {d.adjustedDSCR.toFixed(2)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-red-500">-{d.deterioration.toFixed(2)}</td>
                  <td className="py-2 px-2 text-center">{getDSCRBadge(d.riskLevel)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PD Detail Tab */}
      {subTab === "pd" && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-[10px]">
            <thead className="bg-gray-50">
              <tr className="text-gray-500 uppercase">
                <th className="text-left py-2 px-3">Scenario</th>
                <th className="text-center py-2 px-2">Horizon</th>
                <th className="text-right py-2 px-2">Asset Value</th>
                <th className="text-right py-2 px-2">Debt</th>
                <th className="text-right py-2 px-2">Base Vol</th>
                <th className="text-right py-2 px-2">Adj. Vol</th>
                <th className="text-right py-2 px-2">D-to-D</th>
                <th className="text-right py-2 px-2 font-semibold">PD</th>
                <th className="text-right py-2 px-2">PD (bps)</th>
              </tr>
            </thead>
            <tbody>
              {metrics.probabilityOfDefault.map((p, i) => (
                <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 font-medium truncate max-w-[100px]" style={{ color: getScenarioColor(p.scenarioId) }}>
                    {getScenarioLabel(p.scenarioId)}
                  </td>
                  <td className="py-2 px-2 text-center text-gray-600">{getHorizonLabel(p.horizon)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(p.assetValue)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(p.debt)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{(p.baselineVolatility * 100).toFixed(1)}%</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{(p.adjustedVolatility * 100).toFixed(1)}%</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{p.distanceToDefault.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-gray-700">{formatPercent(p.probabilityOfDefault)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{p.pdBasisPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ECL Detail Tab */}
      {subTab === "ecl" && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-[10px]">
            <thead className="bg-gray-50">
              <tr className="text-gray-500 uppercase">
                <th className="text-left py-2 px-3">Scenario</th>
                <th className="text-center py-2 px-2">Horizon</th>
                <th className="text-right py-2 px-2">PD</th>
                <th className="text-right py-2 px-2">LGD</th>
                <th className="text-right py-2 px-2">EAD</th>
                <th className="text-right py-2 px-2 font-semibold">ECL</th>
              </tr>
            </thead>
            <tbody>
              {metrics.expectedCreditLoss.map((e, i) => (
                <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="py-2 px-3 font-medium truncate max-w-[100px]" style={{ color: getScenarioColor(e.scenarioId) }}>
                    {getScenarioLabel(e.scenarioId)}
                  </td>
                  <td className="py-2 px-2 text-center text-gray-600">{getHorizonLabel(e.horizon)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatPercent(e.pd)}</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{(e.lgd * 100).toFixed(0)}%</td>
                  <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(e.ead)}</td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-red-600">{formatCurrency(e.ecl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
