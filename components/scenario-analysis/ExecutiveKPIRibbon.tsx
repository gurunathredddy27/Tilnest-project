"use client";

import { DollarSign, TrendingUp, Clock } from "lucide-react";

type Props = {
  totalCapex: number;
  totalValueCreated: number;
  avgPaybackYears: number;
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

export default function ExecutiveKPIRibbon({ totalCapex, totalValueCreated, avgPaybackYears }: Props) {
  const roi = totalCapex > 0 ? ((totalValueCreated - totalCapex) / totalCapex) * 100 : 0;
  const roiPositive = roi >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Total CapEx Required */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
            <DollarSign size={16} className="text-red-600" />
          </div>
          <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total CapEx Required</p>
        </div>
        <p className="text-2xl font-bold text-[#0f2f4a]">{formatCurrency(totalCapex)}</p>
      </div>

      {/* Total Projected Value Created */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-[#007a5a]/10 flex items-center justify-center">
            <TrendingUp size={16} className="text-[#007a5a]" />
          </div>
          <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total Projected Value</p>
        </div>
        <p className="text-2xl font-bold text-[#007a5a]">{formatCurrency(totalValueCreated)}</p>
        <p className={`text-xs mt-1 ${roiPositive ? "text-[#007a5a]" : "text-red-500"}`}>
          ROI: {roiPositive ? "+" : ""}{roi.toFixed(0)}%
        </p>
      </div>

      {/* Average Payback Period */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
            <Clock size={16} className="text-amber-600" />
          </div>
          <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Average Payback Period</p>
        </div>
        <p className="text-2xl font-bold text-[#0f2f4a]">
          {avgPaybackYears > 0 ? `${avgPaybackYears.toFixed(1)} yr${avgPaybackYears !== 1 ? "s" : ""}` : "—"}
        </p>
      </div>
    </div>
  );
}
