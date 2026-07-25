"use client";

import { Building2, ArrowLeftRight, TrendingUp, AlertTriangle } from "lucide-react";

type Props = {
  physicalRiskAssets: number;
  transitionRiskAssets: number;
  climateOpportunities: number;
  maxPnlAdjustment: number;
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

export default function AssetExposureRibbon({
  physicalRiskAssets,
  transitionRiskAssets,
  climateOpportunities,
  maxPnlAdjustment,
}: Props) {
  const pnlPositive = maxPnlAdjustment >= 0;

  const cards = [
    {
      label: "Physical Risk Assets",
      value: formatCurrency(physicalRiskAssets),
      sub: "Total asset value exposed to physical hazards",
      icon: Building2,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    {
      label: "Transition Risk Assets",
      value: formatCurrency(transitionRiskAssets),
      sub: "Total exposure to transition pathways",
      icon: ArrowLeftRight,
      iconBg: "bg-orange-50",
      iconColor: "text-orange-600",
    },
    {
      label: "Climate Opportunities",
      value: formatCurrency(climateOpportunities),
      sub: "Potential upside from mapped opportunities",
      icon: TrendingUp,
      iconBg: "bg-[#007a5a]/10",
      iconColor: "text-[#007a5a]",
    },
    {
      label: "Max P&L Adjustment",
      value: (pnlPositive ? "+" : "") + formatCurrency(maxPnlAdjustment),
      sub: "Combined worst-case P&L impact",
      icon: AlertTriangle,
      iconBg: pnlPositive ? "bg-[#007a5a]/10" : "bg-red-50",
      iconColor: pnlPositive ? "text-[#007a5a]" : "text-red-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                <Icon size={16} className={card.iconColor} />
              </div>
              <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">{card.label}</span>
            </div>
            <p className={`text-2xl font-bold ${pnlPositive || card.label !== "Max P&L Adjustment" ? "text-[#0f2f4a]" : "text-red-600"}`}>
              {card.value}
            </p>
            <p className="text-[10px] text-gray-400 mt-1">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
