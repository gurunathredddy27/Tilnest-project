"use client";

import { DollarSign, TrendingDown, Wrench, ArrowRight } from "lucide-react";

type Props = {
  totalAssetValue: number;
  totalClimateImpact: number;
  capexAdaptationGap: number;
  onAssetValueChange: (v: number) => void;
  onCapexGapChange: (v: number) => void;
};

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1e15) return `${sign}$${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toLocaleString()}`;
}

export default function FinancialFlowWidget({
  totalAssetValue,
  totalClimateImpact,
  capexAdaptationGap,
  onAssetValueChange,
  onCapexGapChange,
}: Props) {
  const adjustedValue = totalAssetValue - totalClimateImpact - capexAdaptationGap;
  const impactPct = totalAssetValue > 0 ? ((totalClimateImpact / totalAssetValue) * 100).toFixed(1) : "0.0";
  const gapPct = totalAssetValue > 0 ? ((capexAdaptationGap / totalAssetValue) * 100).toFixed(1) : "0.0";
  const adjustedPct = totalAssetValue > 0 ? ((adjustedValue / totalAssetValue) * 100).toFixed(1) : "0.0";

  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-[#0f2f4a]">Financial Flow & Transparency</h3>
        <p className="text-[10px] text-gray-400 mt-0.5">Asset value adjusted for physical climate impact and adaptation gap</p>
      </div>

      {/* Editable Inputs Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-[10px] font-medium text-gray-500 mb-1">Total Asset Value (USD)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <input
              type="number"
              value={totalAssetValue || ""}
              onChange={(e) => onAssetValueChange(e.target.value === "" ? 0 : Number(e.target.value))}
              placeholder="e.g. 50000000"
              min={0}
              className="w-full border rounded-lg pl-7 pr-3 py-2.5 text-sm text-black font-medium placeholder:text-gray-400"
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-medium text-gray-500 mb-1">CapEx Adaptation Gap (USD)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <input
              type="number"
              value={capexAdaptationGap || ""}
              onChange={(e) => onCapexGapChange(e.target.value === "" ? 0 : Number(e.target.value))}
              placeholder="e.g. 2000000"
              min={0}
              className="w-full border rounded-lg pl-7 pr-3 py-2.5 text-sm text-black font-medium placeholder:text-gray-400"
            />
          </div>
        </div>
      </div>

      {/* Calculation Flow */}
      <div className="flex items-stretch gap-3">
        {/* Current Asset Value */}
        <div className="flex-1 bg-blue-50 rounded-xl p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
            <DollarSign size={18} className="text-blue-600" />
          </div>
          <p className="text-[10px] text-gray-500 mb-1">Current Asset Value</p>
          <p className="text-xl font-bold text-[#0f2f4a]">{formatCurrency(totalAssetValue)}</p>
          <p className="text-[10px] text-gray-400 mt-1">100%</p>
        </div>

        <div className="flex items-center text-gray-300">
          <span className="text-lg">−</span>
        </div>

        {/* Climate Impact */}
        <div className="flex-1 bg-red-50 rounded-xl p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-2">
            <TrendingDown size={18} className="text-red-600" />
          </div>
          <p className="text-[10px] text-gray-500 mb-1">Climate Impact</p>
          <p className="text-xl font-bold text-red-600">{formatCurrency(totalClimateImpact)}</p>
          <p className="text-[10px] text-red-400 mt-1">−{impactPct}%</p>
        </div>

        <div className="flex items-center text-gray-300">
          <span className="text-lg">−</span>
        </div>

        {/* CapEx Gap */}
        <div className="flex-1 bg-amber-50 rounded-xl p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-2">
            <Wrench size={18} className="text-amber-600" />
          </div>
          <p className="text-[10px] text-gray-500 mb-1">Adaptation CapEx Gap</p>
          <p className="text-xl font-bold text-amber-600">{formatCurrency(capexAdaptationGap)}</p>
          <p className="text-[10px] text-amber-400 mt-1">−{gapPct}%</p>
        </div>

        <div className="flex items-center text-gray-300">
          <ArrowRight size={18} />
        </div>

        {/* Adjusted Value */}
        <div className={`flex-1 rounded-xl p-4 text-center ${
          adjustedValue >= 0 ? "bg-[#007a5a]/[0.06]" : "bg-red-50"
        }`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2 ${
            adjustedValue >= 0 ? "bg-[#007a5a]/10" : "bg-red-100"
          }`}>
            <DollarSign size={18} className={adjustedValue >= 0 ? "text-[#007a5a]" : "text-red-600"} />
          </div>
          <p className="text-[10px] text-gray-500 mb-1">Adjusted Value Post-Shock</p>
          <p className={`text-xl font-bold ${adjustedValue >= 0 ? "text-[#007a5a]" : "text-red-600"}`}>
            {formatCurrency(adjustedValue)}
          </p>
          <p className={`text-[10px] mt-1 ${adjustedValue >= 0 ? "text-[#007a5a]/60" : "text-red-400"}`}>
            {adjustedPct}% of original
          </p>
        </div>
      </div>
    </div>
  );
}
