"use client";

import type { PerilImpact, HazardType } from "@/lib/ghg/scenario-analysis/types";
import { PERIL_FINANCIAL_LABELS } from "@/lib/ghg/scenario-analysis/constants";

type Props = {
  perilImpacts: PerilImpact[];
  totalImpact: number;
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

export default function HazardBreakdownCharts({ perilImpacts, totalImpact }: Props) {
  const sorted = [...perilImpacts].sort((a, b) => b.financialImpact - a.financialImpact);
  const maxImpact = Math.max(...sorted.map((p) => p.financialImpact), 1);

  return (
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Hazard Breakdown</h3>
          <p className="text-[10px] text-gray-400 mt-0.5">Financial impact by climate peril</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Total Climate Impact</p>
          <p className="text-lg font-bold text-[#0f2f4a]">{formatCurrency(totalImpact)}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-8 text-xs text-gray-400">
          No peril impacts recorded. Add assets in the Hazard Map tab first.
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((peril) => {
            const meta = PERIL_FINANCIAL_LABELS[peril.hazardType];
            const pct = totalImpact > 0 ? (peril.financialImpact / totalImpact) * 100 : 0;
            const barWidth = maxImpact > 0 ? (peril.financialImpact / maxImpact) * 100 : 0;

            return (
              <div key={peril.hazardType}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="text-xs font-medium text-[#0f2f4a]">{meta.label}</span>
                    <span className="text-[10px] text-gray-400">
                      {peril.assetCount} asset{peril.assetCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-[#0f2f4a]">
                      {formatCurrency(peril.financialImpact)}
                    </span>
                    <span className="text-[10px] text-gray-400 w-10 text-right">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: meta.color,
                      opacity: 0.85,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
