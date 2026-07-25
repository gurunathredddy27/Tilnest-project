"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import { BarChart3, Loader2 } from "lucide-react";
import type { NGFSScenarioDataPoint } from "@/lib/ghg/scenario-analysis/data/ngfs-data";

type Props = {
  company?: string;
  financialYear?: string;
};

type ChartRow = {
  year: number;
  [scenarioLabel: string]: number;
};

const NGFS_VARIABLE_OPTIONS = [
  { value: "Price|Carbon", label: "Carbon Price", unit: "USD/tCO₂" },
  { value: "Secondary Energy|Electricity", label: "Electricity Generation", unit: "EJ/yr" },
  { value: "Secondary Energy|Gases", label: "Gas Supply", unit: "EJ/yr" },
  { value: "Secondary Energy|Liquids", label: "Liquid Fuel Supply", unit: "EJ/yr" },
  { value: "GDP|PPP", label: "GDP (PPP)", unit: "Billion USD/yr" },
  { value: "Price|Energy", label: "Energy Price", unit: "USD/GJ" },
  { value: "Emissions|CO2", label: "CO₂ Emissions", unit: "MtCO₂/yr" },
];

const LINE_COLORS: Record<string, string> = {
  "Net Zero 2050": "#007a5a",
  "Below 2°C": "#2196F3",
  "Delayed Transition": "#FF9800",
  "Current Policies": "#F44336",
  "Nationally Determined Contributions": "#9C27B0",
};

const SCENARIO_ORDER = ["Net Zero 2050", "Below 2°C", "Delayed Transition", "Nationally Determined Contributions", "Current Policies"];

export default function NGFSDataPanel({ company, financialYear }: Props) {
  const [variable, setVariable] = useState(NGFS_VARIABLE_OPTIONS[0].value);
  const [data, setData] = useState<NGFSScenarioDataPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchData = useCallback(async (v: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ variable: v, yearFrom: "2020", yearTo: "2100" });
      const res = await fetch(`/api/scenario-analysis/ngfs-data?${params}`);
      const json = await res.json();
      if (json.success) setData(json.data);
      else setError(json.message || "Failed to fetch");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(variable);
  }, [variable, fetchData]);

  const grouped = data.reduce<Map<number, Map<string, number>>>((acc, dp) => {
    if (!acc.has(dp.year)) acc.set(dp.year, new Map());
    acc.get(dp.year)!.set(dp.scenario, dp.value);
    return acc;
  }, new Map());

  const chartData: ChartRow[] = Array.from(grouped.entries())
    .sort(([a], [b]) => a - b)
    .map(([year, scenarios]) => {
      const row: ChartRow = { year };
      scenarios.forEach((val, label) => { row[label] = val; });
      return row;
    });

  const scenariosInData = [...new Set(data.map((d) => d.scenario))].sort(
    (a, b) => SCENARIO_ORDER.indexOf(a) - SCENARIO_ORDER.indexOf(b)
  );

  const currentUnit = NGFS_VARIABLE_OPTIONS.find((o) => o.value === variable)?.unit || "";

  return (
    <div className="bg-white rounded-xl border">
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="text-[#007a5a]" />
          <h3 className="text-sm font-semibold text-[#0f2f4a]">NGFS Scenario Data</h3>
        </div>
        <select
          value={variable}
          onChange={(e) => setVariable(e.target.value)}
          className="border rounded-lg px-3 py-1.5 text-xs text-black bg-white"
        >
          {NGFS_VARIABLE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label} ({o.unit})</option>
          ))}
        </select>
      </div>

      <div className="p-4">
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={20} className="animate-spin text-gray-400" />
          </div>
        )}

        {error && (
          <div className="text-center py-16 text-xs text-red-500">{error}</div>
        )}

        {!loading && !error && data.length === 0 && (
          <div className="text-center py-16 text-xs text-gray-400">
            No NGFS data available. Seed the database first via <code className="text-[10px] bg-gray-100 px-1 rounded">scripts/parsers/ngfs-iiasa.ts</code>
          </div>
        )}

        {!loading && !error && data.length > 0 && (
          <>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={{ stroke: "#e5e7eb" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={{ stroke: "#e5e7eb" }} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)} />
                  <Tooltip
                    formatter={(value: unknown) => {
                      const n = typeof value === "number" ? value : Number(value) || 0;
                      return [`${n.toFixed(2)} ${currentUnit}`, undefined];
                    }}
                    contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                  {scenariosInData.map((s) => (
                    <Line
                      key={s}
                      type="monotone"
                      dataKey={s}
                      stroke={LINE_COLORS[s] || "#666"}
                      strokeWidth={2}
                      dot={false}
                      name={s}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 max-h-[200px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 text-left text-[10px] text-gray-500">Year</th>
                    {scenariosInData.map((s) => (
                      <th key={s} className="p-2 text-right text-[10px] text-gray-500">{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((row) => (
                    <tr key={row.year} className="border-t hover:bg-gray-50">
                      <td className="p-2 text-[#0f2f4a] font-medium">{row.year}</td>
                      {scenariosInData.map((s) => (
                        <td key={s} className="p-2 text-right text-gray-600">
                          {row[s] !== undefined ? row[s].toFixed(2) : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}