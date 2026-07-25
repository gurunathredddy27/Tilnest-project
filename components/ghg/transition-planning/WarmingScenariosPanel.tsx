"use client";

import { useMemo } from "react";
import {
  Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ComposedChart, Legend,
} from "recharts";
import type { SSPDataset, SSPScenarioResult } from "@/lib/ghg/transition-planning/ssp/types";
import { SSP_SCENARIOS, SSP_FACTOR_ROWS } from "@/lib/ghg/transition-planning/ssp/constants";
import { TrendingDown, AlertTriangle, Shield, Flame } from "lucide-react";

type Props = {
  warmingScenarios: SSPDataset;
};

const SCENARIO_ICONS: Record<string, typeof TrendingDown> = {
  "SSP1-2.6": Shield,
  "SSP2-4.5": TrendingDown,
  "SSP3-7.0": AlertTriangle,
  "SSP5-8.5": Flame,
};

const SCOPE_COLORS = {
  scope1: "#EF4444",
  scope2: "#3B82F6",
  scope3: "#F59E0B",
};

function ScenarioTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-white border rounded-lg shadow-lg p-3 text-sm min-w-[200px]">
      <p className="font-semibold text-[#0F2F4A] mb-2">Year {label}</p>
      <div className="space-y-1">
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
              <span className="text-gray-600">{p.name}</span>
            </span>
            <span className="font-medium text-[#0F2F4A]">
              {Number(p.value).toFixed(2)} tCO₂e
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const WARMING_LABELS: Record<string, { title: string; range: string }> = {
  "<2°C": { title: "Low-warming", range: "below 2 °C" },
  "2-3°C": { title: "Middle-warming", range: "2.1 to 3.5 °C" },
  "3-4°C": { title: "High-warming", range: "2.8 to 4.6 °C" },
  ">4°C": { title: "Highest-warming", range: "3.3 to 5.7 °C" },
};

function ScenarioSummaryCard({ scenario }: { scenario: SSPScenarioResult }) {
  const Icon = SCENARIO_ICONS[scenario.scenarioId] || TrendingDown;
  const { summary, warmingClass } = scenario;
  const wl = WARMING_LABELS[warmingClass] || { title: "Unknown", range: warmingClass };

  const firstPoint = scenario.trajectory[0];
  const lastPoint = scenario.trajectory[scenario.trajectory.length - 1];
  const startYear = firstPoint ? firstPoint.year : 2030;
  const endYear = lastPoint ? lastPoint.year : 2050;
  const baselineTotal = firstPoint ? firstPoint.total : 0;

  const changePct = summary.totalChangePct;
  const absChange = Math.abs(changePct).toFixed(1);
  const isFlat = Math.abs(changePct) <= 0.1;
  const finalEmissions = summary.finalProjectedEmissions.toFixed(0);
  const hasTrend = summary.externalTrendPct > 0.01;
  const hasAction = summary.actionPct > 0.01;

  let narrative: string;

  if (isFlat) {
    narrative = `Under the ${wl.title} (${scenario.scenarioId}) scenario, total emissions remain near the ${startYear} baseline of ${baselineTotal.toFixed(0)} tCO₂e through ${endYear}, with no material impact from internal actions or external trends.`;
  } else if (changePct > 0) {
    const parts: string[] = [];
    if (hasTrend) parts.push(`${summary.externalTrendPct.toFixed(1)}% from external trends`);
    if (hasAction) parts.push(`${summary.actionPct.toFixed(1)}% from internal actions`);
    const driver = parts.length > 0 ? `, driven by ${parts.join(" and ")}` : "";
    const totalSuffix = summary.totalImpactPct > 0.01 ? ` (${summary.totalImpactPct.toFixed(1)}% combined)` : "";
    narrative = `Under the ${wl.title} (${scenario.scenarioId}) scenario, total emissions are projected to fall ${absChange}% — from ${baselineTotal.toFixed(0)} tCO₂e in ${startYear} to ${finalEmissions} tCO₂e by ${endYear}${driver}${totalSuffix}.`;
  } else {
    narrative = `Under the ${wl.title} (${scenario.scenarioId}) scenario, total emissions are projected to rise ${absChange}% — from ${baselineTotal.toFixed(0)} tCO₂e in ${startYear} to ${finalEmissions} tCO₂e by ${endYear}.`;
  }

  return (
    <div className="bg-white rounded-xl border overflow-hidden transition-all hover:shadow-md">
      <div className="p-4">
        <div className="flex items-start gap-2 mb-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${scenario.color}15` }}
          >
            <Icon size={18} style={{ color: scenario.color }} />
          </div>
          <h4 className="text-sm font-semibold" style={{ color: scenario.color }}>{wl.title} - {wl.range} ({scenario.scenarioId})</h4>
        </div>
        <p className="text-xs text-gray-600 leading-relaxed">{narrative}</p>
      </div>
    </div>
  );
}

export default function WarmingScenariosPanel({ warmingScenarios }: Props) {
  const { baseline, scenarios, sbtiPathway } = warmingScenarios;

  const chartData = useMemo(() => {
    const allYears = new Set<number>();
    for (const s of scenarios) {
      for (const p of s.trajectory) allYears.add(p.year);
    }
    for (const p of sbtiPathway) allYears.add(p.year);

    const years = Array.from(allYears).sort((a, b) => a - b);

    return years.map((year) => {
      const row: Record<string, number> = { year };

      if (year === baseline.year) {
        row.scope1 = baseline.scope1;
        row.scope2 = baseline.scope2;
        row.scope3 = baseline.scope3;
        row.baselineTotal = baseline.total;
      } else {
        row.scope1 = 0;
        row.scope2 = 0;
        row.scope3 = 0;
        row.baselineTotal = 0;
      }

      for (const s of scenarios) {
        const pt = s.trajectory.find((t) => t.year === year);
        row[s.scenarioId] = pt ? pt.total : 0;
      }
      const sbtiPt = sbtiPathway.find((p) => p.year === year);
      row.SBTi = sbtiPt ? sbtiPt.requiredTotal : 0;
      return row;
    });
  }, [baseline, scenarios, sbtiPathway]);

  const allTotals = useMemo(() => {
    const vals: number[] = [baseline.total];
    for (const s of scenarios) {
      for (const p of s.trajectory) vals.push(p.total);
    }
    for (const p of sbtiPathway) vals.push(p.requiredTotal);
    return vals;
  }, [baseline, scenarios, sbtiPathway]);

  const yMax = useMemo(() => Math.max(...allTotals) * 1.15 || 100, [allTotals]);

  if (scenarios.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">
        No baseline data available. Add emission records to see warming scenario projections.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Scenario Trajectories Chart */}
      <div className="bg-white rounded-xl border p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-[#0F2F4A]">Warming Scenario Trajectories</h3>
          <p className="text-xs text-gray-500 mt-1">
            Company projected emissions under IPCC Shared Socioeconomic Pathways (SSPs)
          </p>
        </div>

        <ResponsiveContainer width="100%" height={420}>
          <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#000" }} />
            <YAxis
              tick={{ fontSize: 12, fill: "#000" }}
              tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}
              domain={[0, yMax]}
            />
            <Tooltip content={<ScenarioTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(value) => {
                if (value === "scope1") return "Scope 1";
                if (value === "scope2") return "Scope 2";
                if (value === "scope3") return "Scope 3";
                if (value === "SBTi") return "SBTi 1.5°C Pathway";
                return value;
              }}
            />

            <Bar dataKey="scope1" stackId="baseline" name="scope1" fill={SCOPE_COLORS.scope1} opacity={0.7} barSize={50} legendType="rect" />
            <Bar dataKey="scope2" stackId="baseline" name="scope2" fill={SCOPE_COLORS.scope2} opacity={0.7} barSize={50} legendType="rect" />
            <Bar dataKey="scope3" stackId="baseline" name="scope3" fill={SCOPE_COLORS.scope3} opacity={0.7} barSize={50} legendType="rect" />

            {scenarios.map((s) => (
              <Line
                key={s.scenarioId}
                type="monotone"
                dataKey={s.scenarioId}
                name={`${s.scenarioId} (${s.warmingClass})`}
                stroke={s.color}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
            ))}

            <Line
              type="monotone"
              dataKey="SBTi"
              name="SBTi"
              stroke="#8B5CF6"
              strokeDasharray="8 4"
              strokeWidth={2}
              dot={false}
            />

            <ReferenceLine
              y={baseline.total}
              stroke="#0F2F4A"
              strokeDasharray="4 2"
              strokeWidth={1}
              label={{
                value: `Baseline: ${baseline.total.toLocaleString()} tCO₂e`,
                position: "insideTopRight",
                fill: "#0F2F4A",
                fontSize: 11,
                offset: 6,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Scenario Narrative Summaries */}
      <div>
        <h3 className="text-lg font-semibold text-[#0F2F4A] mb-4">Scenario Summary</h3>
        <div className="grid grid-cols-2 gap-4">
          {scenarios.map((s) => (
            <ScenarioSummaryCard key={s.scenarioId} scenario={s} />
          ))}
        </div>
      </div>

      {/* Annex: Detailed Emissions Data */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-5 border-b">
          <h3 className="text-lg font-semibold text-[#0F2F4A]">Annex: Detailed Emissions Data</h3>
          <p className="text-xs text-gray-500 mt-1">Emission Factor Trends by Narrative</p>
          <p className="text-xs text-gray-500 mt-2 leading-relaxed">
            The table below identifies the emission factor assumptions underlying each SSP scenario pathway.
            Each row represents a distinct emission source category; each column shows the methodology
            applied under that scenario. These factors drive the exponential decay projection engine
            and determine the shape of each warming trajectory.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="px-4 py-2.5 text-left font-medium text-gray-500 w-[220px]">Emission Factor</th>
                {scenarios.map((s) => {
                  const label = s.warmingClass === "<2°C" ? "LOW-WARMING"
                    : s.warmingClass === "2-3°C" ? "MIDDLE-WARMING"
                    : s.warmingClass === "3-4°C" ? "HIGH-WARMING"
                    : "HIGHEST-WARMING";
                  return (
                    <th key={s.scenarioId} className="px-4 py-2.5 text-left font-medium text-gray-500">
                      <span className="block text-[10px] tracking-wide text-gray-400 uppercase">{label}</span>
                      <span className="block text-xs text-gray-700">({s.scenarioId})</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {SSP_FACTOR_ROWS.map((category) => (
                <tr key={category} className="border-b last:border-b-0">
                  <td className="px-4 py-2 text-gray-700">{category}</td>
                  {scenarios.map((s) => {
                    const def = SSP_SCENARIOS.find((d) => d.id === s.scenarioId);
                    const factor = def?.factors.find((f) => f.category === category);
                    return (
                      <td key={s.scenarioId} className="px-4 py-2 text-gray-600 font-mono">
                        {factor?.method || "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
