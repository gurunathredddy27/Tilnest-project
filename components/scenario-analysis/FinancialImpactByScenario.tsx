"use client";

import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import type { ScenarioFinancialImpact } from "@/lib/ghg/scenario-analysis/types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";

type Props = {
  impacts: ScenarioFinancialImpact[];
};

type ChartRow = {
  label: string;
  revenueUpside: number;
  revenueDownside: number;
  carbonCost: number;
  color: string;
};

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1e15) return `${sign}$${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toLocaleString()}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload) return null;
  return (
    <div className="bg-white border rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-[#0f2f4a] mb-2">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-500">{p.name}:</span>
          <span className="font-medium text-[#0f2f4a]">{formatCurrency(Math.abs(p.value))}</span>
        </div>
      ))}
    </div>
  );
}

export default function FinancialImpactByScenario({ impacts }: Props) {
  const chartData: ChartRow[] = useMemo(() => {
    return impacts.map((imp) => ({
      label: imp.label,
      revenueUpside: imp.revenueUpside,
      revenueDownside: -imp.revenueDownside,
      carbonCost: imp.carbonCostExposure,
      color: imp.color,
    }));
  }, [impacts]);

  const maxVal = useMemo(() => {
    let m = 0;
    chartData.forEach((d) => {
      m = Math.max(m, Math.abs(d.revenueUpside), Math.abs(d.revenueDownside), d.carbonCost);
    });
    return m;
  }, [chartData]);

  const domainPad = maxVal * 0.2;

  return (
    <div className="bg-white rounded-xl border p-5">
      <h3 className="text-sm font-semibold text-[#0f2f4a] mb-1">Financial Impact by Scenario</h3>
      <p className="text-xs text-gray-400 mb-4">Revenue upside/downside and carbon cost exposure across modeled futures</p>

      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 30, top: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
            <XAxis
              type="number"
              domain={[-(maxVal + domainPad), maxVal + domainPad]}
              tickFormatter={(v) => formatCurrency(Math.abs(v))}
              tick={{ fontSize: 10, fill: "#9CA3AF" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={130}
              tick={{ fontSize: 11, fill: "#0f2f4a", fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 10 }}
              formatter={(value) => <span className="text-gray-600">{value}</span>}
            />
            <ReferenceLine x={0} stroke="#d1d5db" strokeWidth={1} />
            <Bar
              dataKey="revenueUpside"
              name="Revenue Upside"
              fill="#10B981"
              radius={[0, 4, 4, 0]}
              barSize={20}
            />
            <Bar
              dataKey="revenueDownside"
              name="Revenue Downside"
              fill="#EF4444"
              radius={[4, 0, 0, 4]}
              barSize={20}
            />
            <Bar
              dataKey="carbonCost"
              name="Carbon Cost Exposure"
              fill="#F59E0B"
              radius={[0, 4, 4, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
