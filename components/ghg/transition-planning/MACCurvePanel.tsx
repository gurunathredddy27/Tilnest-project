"use client";

import { useMemo, useEffect, useState, useCallback } from "react";
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ZAxis,
} from "recharts";
import type { MACDataset, MACPoint, MACCategory } from "@/lib/ghg/transition-planning/mac/types";
import {
  MAC_CATEGORY_LABELS,
  MAC_CATEGORY_COLORS,
} from "@/lib/ghg/transition-planning/mac/constants";
import { ACTION_TYPE_LABELS } from "@/lib/ghg/transition-planning/constants";

type Props = {
  macCurve: MACDataset;
};

const BUBBLE_SIZE_RANGE: [number, number] = [80, 800];
const BENCHMARK_ADOPTION_MULTIPLIER = 1000;

type BenchmarkPoint = {
  name: string;
  sector: string;
  cluster: string;
  classification: string;
  source: string;
  x: number;       // cumulative abatement proxy
  y: number;       // costUsdPerTCO2e (MAC)
  z: number;       // effectivenessTCO2ePerUnit (bubble size)
  category: MACCategory;
  abatementProxy: number;
  mac: number;
  effectiveness: number;
  isBenchmark: true;
};

function formatTick(value: number): string {
  if (Math.abs(value) >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (Number.isInteger(value)) return value.toString();
  return value.toFixed(1);
}

function niceStep(range: number, targetTicks: number): number {
  const rough = range / targetTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / magnitude;
  if (residual <= 1.5) return magnitude;
  if (residual <= 3.5) return 2 * magnitude;
  if (residual <= 7.5) return 5 * magnitude;
  return 10 * magnitude;
}

function classifyMac(mac: number): MACCategory {
  if (mac < 0) return "PROFITABLE";
  if (mac <= 50) return "LOW_COST";
  return "HIGH_COST";
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  if (d.isBenchmark) {
    return (
      <div className="bg-white border rounded-lg shadow-lg p-3 text-sm min-w-[240px]">
        <p className="font-semibold text-[#0F2F4A] mb-1">{d.name}</p>
        <p className="text-gray-400 text-xs mb-2">Library Benchmark &middot; {d.source}</p>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-500">Sector:</span>
            <span className="font-medium text-[#0F2F4A]">{d.sector}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Classification:</span>
            <span className="font-medium text-[#0F2F4A]">{d.classification?.replace(/_/g, " ")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Marginal Abatement Cost:</span>
            <span className={`font-medium ${d.mac < 0 ? "text-[#0B8F72]" : d.mac <= 50 ? "text-blue-600" : "text-red-600"}`}>
              {d.mac < 0 ? "-" : ""}${Math.abs(d.mac).toFixed(2)}/tCO₂e
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Proxy Abatement (1k units):</span>
            <span className="font-medium text-[#0F2F4A]">{d.abatementProxy.toFixed(2)} tCO₂e</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Per-unit effectiveness:</span>
            <span className="font-medium text-[#0F2F4A]">{d.z.toLocaleString()} tCO₂e/yr</span>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2 italic">Reference benchmark — not organization-specific</p>
      </div>
    );
  }

  return (
    <div className="bg-white border rounded-lg shadow-lg p-3 text-sm min-w-[220px]">
      <p className="font-semibold text-[#0F2F4A] mb-1">{d.name}</p>
      <p className="text-gray-500 text-xs mb-2">{ACTION_TYPE_LABELS[d.type as keyof typeof ACTION_TYPE_LABELS] || d.type} &middot; Target {d.targetYear}</p>
      <div className="space-y-1">
        <div className="flex justify-between">
          <span className="text-gray-500">Total Abatement:</span>
          <span className="font-medium text-[#0F2F4A]">{d.totalAbatement.toFixed(2)} tCO₂e</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Marginal Abatement Cost:</span>
          <span className={`font-medium ${d.mac < 0 ? "text-[#0B8F72]" : d.mac <= 50 ? "text-blue-600" : "text-red-600"}`}>
            {d.mac < 0 ? "-" : ""}${Math.abs(d.mac).toFixed(2)}/tCO₂e
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Capital Expenditure:</span>
          <span className="font-medium text-[#0F2F4A]">${d.capEx.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Category:</span>
          <span className={`font-medium ${d.category === "PROFITABLE" ? "text-[#0B8F72]" : d.category === "LOW_COST" ? "text-blue-600" : "text-red-600"}`}>
            {MAC_CATEGORY_LABELS[d.category as MACCategory]}
          </span>
        </div>
      </div>
    </div>
  );
}

function ActionDot(props: any) {
  const { cx, cy, payload } = props;
  if (!payload || cx === undefined || cy === undefined) return null;
  const maxZ = props.zAxis?.payloadMax || 1;
  const capEx = payload.capEx || 0;
  const r = maxZ > 0 ? BUBBLE_SIZE_RANGE[0] + ((capEx / maxZ) * (BUBBLE_SIZE_RANGE[1] - BUBBLE_SIZE_RANGE[0])) : 12;
  const clampedR = Math.max(8, Math.min(r, 40));
  const cat = (payload.category || "HIGH_COST") as MACCategory;
  const colors = MAC_CATEGORY_COLORS[cat] || MAC_CATEGORY_COLORS.HIGH_COST;
  return <circle cx={cx} cy={cy} r={clampedR} fill={colors.fill} fillOpacity={0.75} stroke={colors.stroke} strokeWidth={2} />;
}

function BenchmarkDot(props: any) {
  const { cx, cy, payload } = props;
  if (!payload || cx === undefined || cy === undefined) return null;
  const maxZ = props.zAxis?.payloadMax || 1;
  const eff = Math.abs(payload.z || 1);
  const r = maxZ > 0 ? BUBBLE_SIZE_RANGE[0] + ((eff / maxZ) * (BUBBLE_SIZE_RANGE[1] - BUBBLE_SIZE_RANGE[0])) : 12;
  const clampedR = Math.max(6, Math.min(r, 36));
  const cat = (payload.category || "HIGH_COST") as MACCategory;
  const colors = MAC_CATEGORY_COLORS[cat] || MAC_CATEGORY_COLORS.HIGH_COST;
  return (
    <g>
      <circle cx={cx} cy={cy} r={clampedR} fill={colors.fill} fillOpacity={0.15} stroke={colors.fill} strokeWidth={2} strokeDasharray="4 3" />
      <circle cx={cx} cy={cy} r={clampedR * 0.5} fill={colors.fill} fillOpacity={0.7} stroke={colors.stroke} strokeWidth={1} />
    </g>
  );
}

export default function MACCurvePanel({ macCurve }: Props) {
  const { points, profitableCount, lowCostCount, highCostCount, totalAbatement, weightedAverageMAC, maxCapEx } = macCurve;
  const [solutions, setSolutions] = useState<any[]>([]);
  const [loadingBenchmarks, setLoadingBenchmarks] = useState(true);
  const [showBenchmarks, setShowBenchmarks] = useState(true);

  const fetchBenchmarks = useCallback(async () => {
    setLoadingBenchmarks(true);
    try {
      const res = await fetch("/api/transition/solutions/catalog?limit=200");
      const data = await res.json();
      if (data.success) {
        setSolutions(data.solutions || []);
      }
    } catch {
    } finally {
      setLoadingBenchmarks(false);
    }
  }, []);

  useEffect(() => { fetchBenchmarks(); }, [fetchBenchmarks]);

  const benchmarkPoints = useMemo(() => {
    const withCost = solutions.filter(
      (s: any) => s.costUsdPerTCO2e != null && s.effectivenessTCO2ePerUnit != null
    );
    const raw = withCost.map((s: any) => ({
      name: s.solutionName,
      sector: s.sector,
      cluster: s.cluster,
      classification: s.classification,
      source: s.source,
      abatementProxy: Math.abs(s.effectivenessTCO2ePerUnit) * BENCHMARK_ADOPTION_MULTIPLIER,
      mac: s.costUsdPerTCO2e,
      effectiveness: Math.abs(s.effectivenessTCO2ePerUnit),
      category: classifyMac(s.costUsdPerTCO2e),
      isBenchmark: true as const,
    }));
    raw.sort((a: any, b: any) => a.mac - b.mac);
    let cum = 0;
    return raw.map((r: any) => {
      cum += r.abatementProxy;
      return { ...r, x: cum, y: r.mac, z: r.effectiveness };
    }) as BenchmarkPoint[];
  }, [solutions]);

  const chartData = useMemo(() => {
    return points.map((p) => ({
      ...p,
      x: p.cumulativeAbatement,
      y: p.mac,
      z: p.capEx,
    }));
  }, [points]);

  const allData = useMemo(() => {
    if (!showBenchmarks) return chartData;
    return [...chartData, ...benchmarkPoints];
  }, [chartData, benchmarkPoints, showBenchmarks]);

  const yDomain = useMemo(() => {
    if (allData.length === 0) return [-100, 200];
    const macs = allData.map((p: any) => p.mac).filter((v: number) => isFinite(v));
    if (macs.length === 0) return [-100, 200];
    const min = Math.min(...macs);
    const max = Math.max(...macs);
    const pad = Math.max(Math.abs(min), Math.abs(max), 50) * 0.2;
    return [Math.min(min - pad, -50), Math.max(max + pad, 50)];
  }, [allData]);

  const xDomain = useMemo(() => {
    if (allData.length === 0) return [0, 100];
    const xs = allData.map((p: any) => p.x).filter((v: number) => isFinite(v));
    if (xs.length === 0) return [0, 100];
    const max = Math.max(...xs);
    const maxVal = max || 1;
    const bubblePad = maxVal * 0.05;
    return [-bubblePad, max * 1.15 || 100];
  }, [allData]);

  const xTicks = useMemo(() => {
    const [min, max] = xDomain;
    const range = max - min;
    const step = niceStep(range, 6);
    const start = Math.ceil(min / step) * step;
    const ticks: number[] = [];
    for (let v = start; v <= max; v += step) {
      ticks.push(Math.round(v * 1e6) / 1e6);
    }
    return ticks;
  }, [xDomain]);

  const yTicks = useMemo(() => {
    const [min, max] = yDomain;
    const range = max - min;
    const step = niceStep(range, 6);
    const start = Math.ceil(min / step) * step;
    const ticks: number[] = [];
    for (let v = start; v <= max; v += step) {
      ticks.push(Math.round(v * 1e6) / 1e6);
    }
    return ticks;
  }, [yDomain]);

  const benchmarkStats = useMemo(() => {
    if (benchmarkPoints.length === 0) return null;
    const profitable = benchmarkPoints.filter((b) => b.category === "PROFITABLE").length;
    const lowCost = benchmarkPoints.filter((b) => b.category === "LOW_COST").length;
    const highCost = benchmarkPoints.filter((b) => b.category === "HIGH_COST").length;
    const avgMac = benchmarkPoints.reduce((s, b) => s + b.mac, 0) / benchmarkPoints.length;
    return { total: benchmarkPoints.length, profitable, lowCost, highCost, avgMac };
  }, [benchmarkPoints]);

  const hasActions = points.length > 0;
  const showEmptyState = !hasActions && !showBenchmarks;

  if (showEmptyState) {
    return (
      <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">
        No active actions with abatement &gt; 0. Add actions in the Internal Actions tab to see the MAC Curve.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.PROFITABLE.fill }} />
            <span className="text-xs text-gray-500">Profitable</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{profitableCount}</p>
          <p className="text-xs text-gray-400">actions</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.LOW_COST.fill }} />
            <span className="text-xs text-gray-500">Low Cost</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{lowCostCount}</p>
          <p className="text-xs text-gray-400">actions (&lt;$50/tCO₂e)</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.HIGH_COST.fill }} />
            <span className="text-xs text-gray-500">High Cost</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{highCostCount}</p>
          <p className="text-xs text-gray-400">actions (&gt;$50/tCO₂e)</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-[#0F2F4A]" />
            <span className="text-xs text-gray-500">Weighted Avg MAC</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">
            {weightedAverageMAC < 0 ? "-" : ""}${Math.abs(weightedAverageMAC).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400">per tCO₂e</p>
        </div>
      </div>

      {/* MAC Curve Chart */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-[#0F2F4A]">Marginal Abatement Cost Curve</h3>
              <p className="text-xs text-gray-500 mt-1">
                {hasActions ? (
                  <>Solid bubbles = your actions | Dashed bubbles = library benchmarks (Drawdown, IRENA &amp; IPCC){' '}</>
                ) : (
                  <>Dashed bubbles = library benchmarks (Drawdown, IRENA &amp; IPCC) — add actions to see your own curve{' '}</>
                )}
                {solutions.length > benchmarkPoints.length && (
                  <span className="text-amber-500">({solutions.length - benchmarkPoints.length} solutions omitted — missing data)</span>
                )}
              </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-gray-700">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.PROFITABLE.fill }} />
              Profitable
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.LOW_COST.fill }} />
              Low Cost (&lt;$50)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.HIGH_COST.fill }} />
              High Cost (&gt;$50)
            </span>
            <label className="flex items-center gap-1.5 ml-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBenchmarks}
                onChange={(e) => setShowBenchmarks(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-gray-300 text-[#0B8F72] focus:ring-[#0B8F72]"
              />
              <span className="text-xs text-gray-500">Show Benchmarks</span>
            </label>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              type="number"
              dataKey="x"
              name="Abatement"
              domain={xDomain}
              ticks={xTicks}
              tickFormatter={formatTick}
              tick={{ fontSize: 12, fill: "#000" }}
              label={{ value: "Cumulative Abatement (tCO₂e)", position: "bottom", offset: 0, style: { fontSize: 12, fill: "#666" } }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="MAC"
              domain={yDomain}
              ticks={yTicks}
              tickFormatter={formatTick}
              tick={{ fontSize: 12, fill: "#000" }}
              label={{ value: "MAC ($/tCO₂e)", angle: -90, position: "insideLeft", offset: -5, style: { fontSize: 12, fill: "#666" } }}
            />
            <ZAxis type="number" dataKey="z" range={BUBBLE_SIZE_RANGE} name="Size" />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3", stroke: "#ccc" }} />
            <ReferenceLine y={0} stroke="#374151" strokeWidth={2} strokeDasharray="4 2" label={{ value: "Break-even", position: "insideTopLeft", fill: "#374151", fontSize: 11, offset: 6 }} />
            <ReferenceLine y={50} stroke="#EF4444" strokeDasharray="6 3" strokeWidth={1} label={{ value: "$50 threshold", position: "insideBottomRight", fill: "#EF4444", fontSize: 11, offset: 6 }} />
            {hasActions && (
              <Scatter data={chartData} shape={<ActionDot />} isAnimationActive={true} animationDuration={600} />
            )}
            {showBenchmarks && benchmarkPoints.length > 0 && (
              <Scatter data={benchmarkPoints} shape={<BenchmarkDot />} isAnimationActive={true} animationDuration={600} />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Benchmark Stats Banner */}
      {showBenchmarks && benchmarkStats && (
        <div className="bg-gray-50 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-[#0F2F4A]">Solutions Library Benchmarks</span>
              <span className="text-xs text-gray-500">{benchmarkStats.total} of {solutions.length} solutions with cost + effectiveness data</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-700">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.PROFITABLE.fill }} />
                {benchmarkStats.profitable} profitable
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.LOW_COST.fill }} />
                {benchmarkStats.lowCost} low cost
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: MAC_CATEGORY_COLORS.HIGH_COST.fill }} />
                {benchmarkStats.highCost} high cost
              </span>
              <span className="text-gray-500 ml-2">Avg MAC: ${benchmarkStats.avgMac.toFixed(2)}/tCO₂e</span>
            </div>
          </div>
        </div>
      )}

      {/* Actions Table */}
      {hasActions && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="text-lg font-semibold text-[#0F2F4A]">Actions Ranked by MAC</h3>
            <p className="text-xs text-gray-500 mt-1">Sorted by cost-effectiveness — most abatement per dollar first</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-gray-500 text-xs">#</th>
                <th className="p-3 text-gray-500 text-xs">Category</th>
                <th className="p-3 text-gray-500 text-xs">Action Name</th>
                <th className="p-3 text-gray-500 text-xs">Type</th>
                <th className="p-3 text-gray-500 text-xs">Target Year</th>
                <th className="p-3 text-gray-500 text-xs text-right">Abatement (tCO₂e)</th>
                <th className="p-3 text-gray-500 text-xs text-right">MAC ($/tCO₂e)</th>
                <th className="p-3 text-gray-500 text-xs text-right">CapEx</th>
                <th className="p-3 text-gray-500 text-xs text-right">Annual Savings</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p, i) => (
                <tr key={p.actionId} className="border-t hover:bg-gray-50">
                  <td className="p-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="p-3">
                    <span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: MAC_CATEGORY_COLORS[p.category].fill }} />
                    <span className="text-xs text-gray-600">{MAC_CATEGORY_LABELS[p.category]}</span>
                  </td>
                  <td className="p-3 font-medium text-[#0F2F4A]">{p.name}</td>
                  <td className="p-3 text-gray-600">{ACTION_TYPE_LABELS[p.type as keyof typeof ACTION_TYPE_LABELS] || p.type}</td>
                  <td className="p-3 text-gray-600">{p.targetYear}</td>
                  <td className="p-3 text-right font-medium text-[#0F2F4A]">{p.totalAbatement.toFixed(2)}</td>
                  <td className={`p-3 text-right font-semibold ${p.mac < 0 ? "text-[#0B8F72]" : p.mac <= 50 ? "text-blue-600" : "text-red-600"}`}>
                    {p.mac < 0 ? "-" : ""}${Math.abs(p.mac).toFixed(2)}
                  </td>
                  <td className="p-3 text-right text-gray-600">${p.capEx.toLocaleString()}</td>
                  <td className="p-3 text-right text-gray-600">${p.annualOperatingSavings.toFixed(2)}/yr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Benchmark Table */}
      {showBenchmarks && benchmarkPoints.length > 0 && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h3 className="text-lg font-semibold text-[#0F2F4A]">Solutions Library Benchmarks</h3>
            <p className="text-xs text-gray-500 mt-1">
              Reference solutions from Project Drawdown, IRENA &amp; IPCC. Abatement shown at {BENCHMARK_ADOPTION_MULTIPLIER.toLocaleString()}-unit adoption proxy.
            </p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-gray-500 text-xs">#</th>
                <th className="p-3 text-gray-500 text-xs">Category</th>
                <th className="p-3 text-gray-500 text-xs">Solution Name</th>
                <th className="p-3 text-gray-500 text-xs">Sector</th>
                <th className="p-3 text-gray-500 text-xs">Classification</th>
                <th className="p-3 text-gray-500 text-xs text-right">MAC ($/tCO₂e)</th>
                <th className="p-3 text-gray-500 text-xs text-right">Proxy Abatement (tCO₂e)</th>
                <th className="p-3 text-gray-500 text-xs text-right">Per-unit (tCO₂e/yr)</th>
              </tr>
            </thead>
            <tbody>
              {benchmarkPoints.map((b, i) => (
                <tr key={b.name} className="border-t hover:bg-gray-50 text-gray-500">
                  <td className="p-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="p-3">
                    <span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: MAC_CATEGORY_COLORS[b.category].fill }} />
                    <span className="text-xs text-gray-400">{MAC_CATEGORY_LABELS[b.category]}</span>
                  </td>
                  <td className="p-3 font-medium text-[#0F2F4A]">{b.name}</td>
                  <td className="p-3 text-gray-500 text-xs">{b.sector}</td>
                  <td className="p-3">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                      {b.classification?.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className={`p-3 text-right font-semibold ${b.mac < 0 ? "text-[#0B8F72]" : b.mac <= 50 ? "text-blue-600" : "text-red-600"}`}>
                    {b.mac < 0 ? "-" : ""}${Math.abs(b.mac).toFixed(2)}
                  </td>
                  <td className="p-3 text-right text-gray-500">{b.abatementProxy.toFixed(2)}</td>
                  <td className="p-3 text-right text-gray-500">{b.effectiveness.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3 bg-gray-50 border-t text-[10px] text-gray-400 italic">
            Reference benchmark — abatement shown at {BENCHMARK_ADOPTION_MULTIPLIER.toLocaleString()}-unit adoption. Not organization-specific.
            {solutions.length > benchmarkPoints.length && (
              <span className="block mt-1 text-amber-500 not-italic">
                {solutions.length - benchmarkPoints.length} solutions omitted from benchmarks — they lack cost and/or per-unit effectiveness data in the source dataset.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
