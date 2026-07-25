"use client";

import { useState, useCallback } from "react";
import type {
  MCOutput,
  MCMetricDistribution,
  PercentileSummary,
} from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import {
  Play,
  AlertTriangle,
  Loader2,
  Settings,
  Target,
  Sliders,
  Zap,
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

function PercentileBar({
  p5,
  p50,
  p95,
  max,
  color,
}: {
  p5: number;
  p50: number;
  p95: number;
  max: number;
  color: string;
}) {
  const p5Pct = max > 0 ? (p5 / max) * 100 : 0;
  const p50Pct = max > 0 ? (p50 / max) * 100 : 0;
  const p95Pct = max > 0 ? (p95 / max) * 100 : 0;

  return (
    <div className="relative h-4 bg-gray-100 rounded overflow-hidden">
      <div
        className="absolute h-full opacity-20 rounded"
        style={{ left: 0, width: `${p95Pct}%`, backgroundColor: color }}
      />
      <div
        className="absolute h-full opacity-40 rounded"
        style={{ left: 0, width: `${p50Pct}%`, backgroundColor: color }}
      />
      <div
        className="absolute h-full rounded"
        style={{ left: 0, width: `${p5Pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

function HistogramChart({
  bins,
  color,
  width = 400,
  height = 100,
}: {
  bins: [number, number][];
  color: string;
  width?: number;
  height?: number;
}) {
  if (bins.length === 0) return null;
  const maxCount = Math.max(...bins.map(([, c]) => c), 1);
  const barWidth = Math.max(1, width / bins.length - 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: height }}>
      {bins.map(([, count], i) => {
        const barHeight = (count / maxCount) * (height - 20);
        return (
          <rect
            key={i}
            x={(i / bins.length) * width}
            y={height - 10 - barHeight}
            width={barWidth}
            height={barHeight}
            fill={color}
            opacity={0.7}
          />
        );
      })}
      <line x1={0} y1={height - 10} x2={width} y2={height - 10} stroke="#d1d5db" strokeWidth={0.5} />
    </svg>
  );
}

function PercentileRow({ label, p }: { label: string; p: PercentileSummary }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[10px] text-gray-600 w-16">{label}</span>
      <div className="flex items-center gap-3 text-[10px] font-mono text-gray-700">
        <span>P5: {formatCurrency(p.p5)}</span>
        <span className="font-semibold">P50: {formatCurrency(p.p50)}</span>
        <span>P95: {formatCurrency(p.p95)}</span>
        <span className="text-orange-600">P99.5: {formatCurrency(p.p99P5)}</span>
      </div>
    </div>
  );
}

export default function MonteCarloPanel({ company, financialYear }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MCOutput | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [params, setParams] = useState({
    scenarioId: "NGFS_NET_ZERO_2050" as string,
    horizon: "LONG" as "SHORT" | "MEDIUM" | "LONG",
    numRuns: 10000,
    useCopula: true,
    seed: "" as string,
    baselineEBITDA: 10000000,
    totalDebt: 5000000,
    annualDebtService: 800000,
    baselineRevenue: 25000000,
    lgd: 0.45,
  });

  const [activeTab, setActiveTab] = useState<"var" | "ebitda" | "dscr" | "pd" | "ecl">("var");
  const [expandedDist, setExpandedDist] = useState<string | null>(null);

  const runSimulation = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/scenario-analysis/monte-carlo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          financialYear,
          ...params,
          seed: params.seed !== "" ? Number(params.seed) : undefined,
          horizons: [params.horizon],
        }),
      });
      const json = await res.json();
      if (json.success) {
        setResult(json.result);
      } else {
        setError(json.message || "Monte Carlo simulation failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, params]);

  const metricColor: Record<string, string> = {
    "Climate VaR": "#ef4444",
    "EBITDA Impact": "#f97316",
    "DSCR": "#3b82f6",
    "Probability of Default": "#a855f7",
    "Expected Credit Loss": "#eab308",
  };

  const SUB_TABS = [
    { key: "var", label: "VaR Distribution", icon: Target },
    { key: "ebitda", label: "EBITDA Impact", icon: Sliders },
    { key: "dscr", label: "DSCR", icon: Sliders },
    { key: "pd", label: "PD Distribution", icon: AlertTriangle },
    { key: "ecl", label: "ECL Distribution", icon: Zap },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={18} className="text-purple-600" />
          <h3 className="text-sm font-semibold text-gray-900">Monte Carlo Simulation</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
          >
            <Settings size={12} />
            Parameters
          </button>
          <button
            onClick={runSimulation}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-xs font-medium rounded hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
            {loading ? "Running..." : `Run ${params.numRuns.toLocaleString()}`}
          </button>
        </div>
      </div>

      {/* Parameters */}
      {showSettings && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Scenario</span>
              <select
                value={params.scenarioId}
                onChange={(e) => setParams({ ...params, scenarioId: e.target.value })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black bg-white"
              >
                {NGFS_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Horizon</span>
              <select
                value={params.horizon}
                onChange={(e) => setParams({ ...params, horizon: e.target.value as typeof params.horizon })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black bg-white"
              >
                <option value="SHORT">2030 (Short)</option>
                <option value="MEDIUM">2040 (Medium)</option>
                <option value="LONG">2050 (Long)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Num Runs</span>
              <input
                type="number"
                value={params.numRuns}
                onChange={(e) => setParams({ ...params, numRuns: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Baseline EBITDA</span>
              <input
                type="number"
                value={params.baselineEBITDA}
                onChange={(e) => setParams({ ...params, baselineEBITDA: Number(e.target.value) })}
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">LGD</span>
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
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-medium text-gray-500 uppercase">Seed (blank=random)</span>
              <input
                type="number"
                value={params.seed}
                onChange={(e) => setParams({ ...params, seed: e.target.value })}
                placeholder="Random"
                className="border border-gray-300 rounded px-2 py-1 text-xs text-black"
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-700 mt-3">
            <input
              type="checkbox"
              checked={params.useCopula}
              onChange={(e) => setParams({ ...params, useCopula: e.target.checked })}
              className="rounded"
            />
            Use Gaussian Copula for correlated sampling
          </label>
        </div>
      )}

      {/* Loading */}
      {loading && !result && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 size={32} className="animate-spin text-purple-400" />
          <p className="text-xs text-gray-500">Running {params.numRuns.toLocaleString()} Monte Carlo simulations...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <AlertTriangle size={24} className="text-red-400" />
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={runSimulation} className="text-xs text-blue-600 underline">Retry</button>
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Metadata Banner */}
          <div className="flex items-center gap-4 px-3 py-2 bg-purple-50 border border-purple-100 rounded-lg text-[10px] text-purple-700">
            <span>{getScenarioLabel(result.scenarioId)}</span>
            <span>{getHorizonLabel(result.horizon)}</span>
            <span>{result.numRuns.toLocaleString()} runs</span>
            <span>{result.useCopula ? "Copula" : "Independent"}</span>
            <span>{result.executionTimeMs}ms</span>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-[10px] font-medium text-gray-500 uppercase">VaR P95</div>
              <div className="text-lg font-bold text-red-600 mt-1">{formatCurrency(result.cvaRPercentiles.p95)}</div>
              <div className="text-[10px] text-gray-500 mt-0.5">Mean: {formatCurrency(result.cvaRPercentiles.mean)}</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-[10px] font-medium text-gray-500 uppercase">PD P95</div>
              <div className="text-lg font-bold text-purple-600 mt-1">{formatPercent(result.pdPercentiles.p95)}</div>
              <div className="text-[10px] text-gray-500 mt-0.5">Mean: {formatPercent(result.pdPercentiles.mean)}</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-[10px] font-medium text-gray-500 uppercase">DSCR P5 (worst)</div>
              <div className="text-lg font-bold text-blue-600 mt-1">{result.dscrPercentiles.p5.toFixed(2)}</div>
              <div className="text-[10px] text-gray-500 mt-0.5">P50: {result.dscrPercentiles.p50.toFixed(2)}</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="text-[10px] font-medium text-gray-500 uppercase">EBITDA Impact P95</div>
              <div className="text-lg font-bold text-orange-600 mt-1">{formatCurrency(result.ebitdaImpactPercentiles.p95)}</div>
              <div className="text-[10px] text-gray-500 mt-0.5">Mean: {formatCurrency(result.ebitdaImpactPercentiles.mean)}</div>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-1 border-b border-gray-200">
            {SUB_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as typeof activeTab)}
                  className={`flex items-center gap-1 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? "border-purple-600 text-purple-700"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Icon size={12} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Metric Distribution Tabs */}
          {(["var", "ebitda", "dscr", "pd", "ecl"] as const).map((tab) => {
            const metricNameMap = {
              var: "Climate VaR",
              ebitda: "EBITDA Impact",
              dscr: "DSCR",
              pd: "Probability of Default",
              ecl: "Expected Credit Loss",
            } as const;
            const targetName = metricNameMap[tab];
            const dist: MCMetricDistribution | undefined = result.distributions.find((d) => d.metricName === targetName);
            const color = metricColor[targetName] || "#6b7280";
            const isExpanded = expandedDist === tab;

            return (
              <div key={tab} className={activeTab === tab ? "flex flex-col gap-4" : "hidden"}>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-gray-700">{targetName} Distribution</h4>
                    {dist && (
                      <span className="text-[10px] text-gray-500">
                        {formatCurrency(dist.percentiles.p5)} — {formatCurrency(dist.percentiles.p50)} — {formatCurrency(dist.percentiles.p95)}
                      </span>
                    )}
                  </div>
                  {dist && (
                    <>
                      <PercentileBar
                        p5={dist.percentiles.p5}
                        p50={dist.percentiles.p50}
                        p95={dist.percentiles.p95}
                        max={dist.percentiles.max || dist.percentiles.p95 * 1.5}
                        color={color}
                      />
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                        <div className="bg-gray-50 rounded p-2">
                          <div className="text-gray-500">Mean</div>
                          <div className="font-mono font-semibold text-gray-800">{formatCurrency(dist.percentiles.mean)}</div>
                        </div>
                        <div className="bg-gray-50 rounded p-2">
                          <div className="text-gray-500">Std Dev</div>
                          <div className="font-mono text-gray-700">{formatCurrency(dist.percentiles.stddev)}</div>
                        </div>
                        <div className="bg-gray-50 rounded p-2">
                          <div className="text-gray-500">Min</div>
                          <div className="font-mono text-gray-700">{formatCurrency(dist.percentiles.min)}</div>
                        </div>
                        <div className="bg-gray-50 rounded p-2">
                          <div className="text-gray-500">Max</div>
                          <div className="font-mono text-orange-600">{formatCurrency(dist.percentiles.max)}</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Expand/collapse histogram */}
                {dist && dist.histogram.length > 0 && (
                  <div className="bg-white border border-gray-200 rounded-lg">
                    <button
                      onClick={() => setExpandedDist(isExpanded ? null : tab)}
                      className="w-full flex items-center justify-between px-4 py-2 text-xs text-gray-600 hover:bg-gray-50"
                    >
                      <span>Histogram</span>
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                    {isExpanded && (
                      <div className="px-4 pb-4">
                        <HistogramChart bins={dist.histogram} color={color} />
                      </div>
                    )}
                  </div>
                )}

                {/* Percentile Summary Table */}
                {dist && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h4 className="text-xs font-semibold text-gray-700 mb-3">Full Percentile Summary</h4>
                    <div className="divide-y divide-gray-100">
                      <PercentileRow label="P5" p={dist.percentiles} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* Empty State */}
      {!result && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Zap size={32} className="text-purple-300" />
          <p className="text-xs text-gray-500">Select a scenario and click "Run" to generate stochastic distributions</p>
        </div>
      )}
    </div>
  );
}
