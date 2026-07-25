"use client";

import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Line, ComposedChart,
} from "recharts";
import type { AnnualProjection, OpportunityCategory } from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  CATEGORY_CHART_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";

type Props = {
  projections: AnnualProjection[];
};

type ChartRow = {
  year: number;
  PRODUCTS_SERVICES: number;
  ENERGY_SOURCE: number;
  RESOURCE_EFFICIENCY: number;
  MARKETS: number;
  annualTotal: number;
  cumulative: number;
};

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1e15) return `${sign}$${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toLocaleString()}`;
}

const CATEGORIES: OpportunityCategory[] = ["PRODUCTS_SERVICES", "ENERGY_SOURCE", "RESOURCE_EFFICIENCY", "MARKETS"];

export default function CumulativeValueChart({ projections }: Props) {
  const chartData = useMemo<ChartRow[]>(() => {
    let cumulative = 0;
    return projections
      .sort((a, b) => a.year - b.year)
      .map((p) => {
        const annualTotal = CATEGORIES.reduce(
          (sum, cat) => sum + (p.valueByCategory[cat] || 0), 0
        );
        cumulative += annualTotal;
        return {
          year: p.year,
          PRODUCTS_SERVICES: p.valueByCategory.PRODUCTS_SERVICES || 0,
          ENERGY_SOURCE: p.valueByCategory.ENERGY_SOURCE || 0,
          RESOURCE_EFFICIENCY: p.valueByCategory.RESOURCE_EFFICIENCY || 0,
          MARKETS: p.valueByCategory.MARKETS || 0,
          annualTotal,
          cumulative,
        };
      });
  }, [projections]);

  const maxCumulative = chartData.length > 0 ? chartData[chartData.length - 1].cumulative : 0;

  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Cumulative Value Creation</h3>
          <p className="text-[10px] text-gray-400 mt-0.5">Annual value by opportunity category with cumulative trendline</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-500">Total (End of Period)</p>
          <p className="text-lg font-bold text-[#007a5a]">{formatCurrency(maxCumulative)}</p>
        </div>
      </div>

      {projections.length === 0 ? (
        <div className="text-center py-16 text-xs text-gray-400">
          No projections yet. Configure annual values in the projection editor below.
        </div>
      ) : (
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: "#6b7280" }}
                axisLine={{ stroke: "#e5e7eb" }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 10, fill: "#6b7280" }}
                axisLine={{ stroke: "#e5e7eb" }}
                tickFormatter={(v) => formatCurrency(v)}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 10, fill: "#6b7280" }}
                axisLine={{ stroke: "#e5e7eb" }}
                tickFormatter={(v) => formatCurrency(v)}
              />
              <Tooltip
                formatter={(value, name) => {
                  const num = typeof value === "number" ? value : Number(value) || 0;
                  if (name === "Cumulative") return [formatCurrency(num), String(name)];
                  return [formatCurrency(num), OPPORTUNITY_CATEGORY_LABELS[String(name) as OpportunityCategory] || String(name)];
                }}
                contentStyle={{ fontSize: 11, borderRadius: 8 }}
              />
              <Legend
                formatter={(value) => OPPORTUNITY_CATEGORY_LABELS[value as OpportunityCategory] || value}
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 10 }}
              />

              {/* Stacked bars by category */}
              {CATEGORIES.map((cat) => (
                <Bar
                  key={cat}
                  yAxisId="left"
                  dataKey={cat}
                  stackId="value"
                  fill={CATEGORY_CHART_COLORS[cat]}
                  radius={cat === "MARKETS" ? [3, 3, 0, 0] : [0, 0, 0, 0]}
                />
              ))}

              {/* Cumulative trendline */}
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="cumulative"
                stroke="#0f2f4a"
                strokeWidth={2}
                dot={{ r: 3, fill: "#0f2f4a" }}
                name="Cumulative"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Category Legend */}
      {projections.length > 0 && (
        <div className="flex items-center justify-center gap-5 mt-4 pt-3 border-t">
          {CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: CATEGORY_CHART_COLORS[cat] }} />
              <span className="text-[10px] text-gray-500">{OPPORTUNITY_CATEGORY_LABELS[cat]}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-0.5 bg-[#0f2f4a] rounded" />
            <span className="text-[10px] text-gray-500">Cumulative</span>
          </div>
        </div>
      )}
    </div>
  );
}
