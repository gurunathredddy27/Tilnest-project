"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import type {
  ICAAPOutput,
  ICAAPScenarioResult,
} from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import {
  Shield,
  AlertTriangle,
  Loader2,
  Settings,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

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

function getHorizonLabel(h: string): string {
  switch (h) {
    case "SHORT": return "2030";
    case "MEDIUM": return "2040";
    case "LONG": return "2050";
    default: return h;
  }
}

function ComplianceBadge({ compliant }: { compliant: boolean }) {
  return compliant ? (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-800 border border-green-200">
      <CheckCircle2 size={10} /> Compliant
    </span>
  ) : (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-800 border border-red-200">
      <XCircle size={10} /> Breach
    </span>
  );
}

export default function ICAAPCapitalPanel({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [icaap, setIcaap] = useState<ICAAPOutput | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [expandedScenario, setExpandedScenario] = useState<string | null>(null);

  const [params, setParams] = useState({
    regulatoryMinimumRatio: 0.08,
    managementBufferPct: 0.20,
    riskWeightedAssets: 100000000,
    currentCapital: 9600000,
    numRuns: 10000,
    useCopula: true,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/scenario-analysis/icaap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, financialYear, ...params }),
      });
      const json = await res.json();
      if (json.success) {
        setIcaap(json.icaap);
      } else {
        setError(json.message || "Failed to calculate ICAAP buffer");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, params]);

  useEffect(() => {
    if (company) fetchData();
  }, [company, fetchData]);

  const scenarioGroups = useMemo(() => {
    if (!icaap) return [];
    const map = new Map<string, ICAAPScenarioResult[]>();
    for (const r of icaap.results) {
      const arr = map.get(r.scenarioId) || [];
      arr.push(r);
      map.set(r.scenarioId, arr);
    }
    return Array.from(map.entries());
  }, [icaap]);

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

  if (!icaap) return null;

  const worstResult = icaap.results.reduce(
    (w, r) => (w === null || r.icaapRatio < w.icaapRatio ? r : w),
    null as ICAAPScenarioResult | null
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-indigo-600" />
          <h3 className="text-sm font-semibold text-gray-900">ICAAP Capital Buffer</h3>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
        >
          <Settings size={12} />
          Parameters
        </button>
      </div>

      {/* Parameters */}
      {showSettings && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Regulatory Min Ratio</span>
              <input
                type="number"
                step="0.005"
                min="0"
                max="1"
                value={params.regulatoryMinimumRatio}
                onChange={(e) => setParams({ ...params, regulatoryMinimumRatio: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Management Buffer %</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={params.managementBufferPct}
                onChange={(e) => setParams({ ...params, managementBufferPct: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Risk-Weighted Assets</span>
              <input
                type="number"
                value={params.riskWeightedAssets}
                onChange={(e) => setParams({ ...params, riskWeightedAssets: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Current Capital (USD)</span>
              <input
                type="number"
                value={params.currentCapital}
                onChange={(e) => setParams({ ...params, currentCapital: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">MC Runs</span>
              <input
                type="number"
                value={params.numRuns}
                onChange={(e) => setParams({ ...params, numRuns: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
          </div>
          <button
            onClick={fetchData}
            className="mt-3 px-3 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700"
          >
            Recalculate
          </button>
        </div>
      )}

      {/* Compliance Banner */}
      <div className={`flex items-center justify-between px-4 py-3 rounded-lg border ${
        worstResult?.compliant ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
      }`}>
        <div className="flex items-center gap-3">
          {worstResult?.compliant ? <CheckCircle2 size={20} className="text-green-600" /> : <XCircle size={20} className="text-red-600" />}
          <div>
            <div className="text-sm font-semibold text-gray-900">
              {worstResult?.compliant ? "ICAAP Compliant (All Scenarios)" : "ICAAP Capital Shortfall Detected"}
            </div>
            <div className="text-[10px] text-gray-600 mt-0.5">
              Current capital: {formatCurrency(icaap.currentCapital)} | Worst ratio: {formatPercent(icaap.worstICAAPRatio)}
            </div>
          </div>
        </div>
        <ComplianceBadge compliant={worstResult?.compliant ?? true} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Worst ICAAP Ratio</div>
          <div className="text-lg font-bold text-indigo-600 mt-1">{formatPercent(icaap.worstICAAPRatio)}</div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {worstResult ? `${getScenarioLabel(worstResult.scenarioId)} ${getHorizonLabel(worstResult.horizon)}` : "—"}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Total Capital Required</div>
          <div className="text-lg font-bold text-orange-600 mt-1">{formatCurrency(icaap.totalCapitalNeeded)}</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Across all scenarios</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Capital Coverage</div>
          <div className={`text-lg font-bold mt-1 ${icaap.worstICAAPRatio >= 1.0 ? "text-green-600" : "text-red-600"}`}>
            {formatPercent(icaap.worstICAAPRatio)}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">Actual capital / worst-case requirement</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-medium text-gray-500 uppercase">Results Count</div>
          <div className="text-lg font-bold text-gray-900 mt-1">{icaap.results.length}</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Scenario-horizon combos</div>
        </div>
      </div>

      {/* Scenario Drill-down */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2 border-b border-gray-100 bg-gray-50">
          <h4 className="text-xs font-semibold text-gray-700">Scenario-Level ICAAP Breakdown</h4>
        </div>
        {scenarioGroups.map(([scenarioId, results]) => {
          const isExpanded = expandedScenario === scenarioId;
          const worstForScenario = results.reduce((w, r) => (r.icaapRatio < w.icaapRatio ? r : w), results[0]);

          return (
            <div key={scenarioId} className="border-b border-gray-100 last:border-b-0">
              <button
                onClick={() => setExpandedScenario(isExpanded ? null : scenarioId)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold" style={{ color: getScenarioColor(scenarioId) }}>
                    {getScenarioLabel(scenarioId)}
                  </span>
                  <ComplianceBadge compliant={worstForScenario.compliant} />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-gray-600">
                    ICAAP: {formatPercent(worstForScenario.icaapRatio)}
                  </span>
                  {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-1">
                  <table className="w-full text-[10px]">
                    <thead className="bg-gray-50">
                      <tr className="text-gray-500 uppercase">
                        <th className="text-left py-2 px-3">Horizon</th>
                        <th className="text-right py-2 px-2">Base CVaR</th>
                        <th className="text-right py-2 px-2">P99.5 CVaR</th>
                        <th className="text-right py-2 px-2">Climate Stress</th>
                        <th className="text-right py-2 px-2">Mgmt Buffer</th>
                        <th className="text-right py-2 px-2">Min Regulatory</th>
                        <th className="text-right py-2 px-2 font-semibold">Total Required</th>
                        <th className="text-right py-2 px-2 font-semibold">ICAAP Ratio</th>
                        <th className="text-center py-2 px-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results
                        .sort((a, b) => a.horizonYear - b.horizonYear)
                        .map((r) => (
                          <tr key={`${r.scenarioId}-${r.horizon}`} className="border-t border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-3 font-medium text-gray-700">{getHorizonLabel(r.horizon)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.baseCVaR)}</td>
                            <td className="py-2 px-2 text-right font-mono text-orange-600">{formatCurrency(r.p995CVaR)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.climateStressCapital)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.managementBuffer)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-600">{formatCurrency(r.minimumRegulatoryCapital)}</td>
                            <td className="py-2 px-2 text-right font-mono font-semibold text-gray-800">{formatCurrency(r.totalRequiredCapital)}</td>
                            <td className="py-2 px-2 text-right font-mono font-semibold text-gray-800">{formatPercent(r.icaapRatio)}</td>
                            <td className="py-2 px-2 text-center"><ComplianceBadge compliant={r.compliant} /></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
