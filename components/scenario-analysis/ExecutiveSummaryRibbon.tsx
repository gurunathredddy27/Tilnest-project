"use client";

import type { ExecutiveSummaryKPIs, AutoCalculatedKPIs } from "@/lib/ghg/scenario-analysis/types";
import { Flame, ShieldAlert, DollarSign, TrendingUp, Layers, Zap, Shield, Activity, BarChart3 } from "lucide-react";

type Props = {
  kpis: ExecutiveSummaryKPIs;
  autoKPIs?: AutoCalculatedKPIs | null;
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

function formatPercent(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}

export default function ExecutiveSummaryRibbon({ kpis, autoKPIs }: Props) {
  const manualCards = [
    {
      label: "Total Climate Footprint",
      value: formatCurrency(kpis.totalFootprint),
      sub: "Aggregate exposure across all risk categories",
      icon: Flame,
      iconBg: "bg-red-50",
      iconColor: "text-red-600",
    },
    {
      label: "Stranded Asset Risk",
      value: formatCurrency(kpis.strandedAssetRisk),
      sub: "Potential write-down of fossil-linked assets",
      icon: ShieldAlert,
      iconBg: "bg-orange-50",
      iconColor: "text-orange-600",
    },
    {
      label: "Carbon Price Exposure",
      value: formatCurrency(kpis.carbonPriceExposure),
      sub: "Annual cost under weighted-average scenario",
      icon: DollarSign,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
    },
    {
      label: "Transition Opportunity",
      value: formatCurrency(kpis.transitionOpportunity),
      sub: "Revenue upside from mapped opportunities",
      icon: TrendingUp,
      iconBg: "bg-[#007a5a]/10",
      iconColor: "text-[#007a5a]",
    },
    {
      label: "TCFD Scenarios Modeled",
      value: String(kpis.tfcdScenarioCount),
      sub: "NGFS-aligned scenario futures assessed",
      icon: Layers,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
  ];

  const autoCards = autoKPIs
    ? [
        {
          label: "Climate VaR (CVaR)",
          value: formatCurrency(autoKPIs.climateVaR),
          sub: "Scenario-weighted climate value-at-risk",
          icon: TrendingUp,
          iconBg: "bg-purple-50",
          iconColor: "text-purple-600",
        },
        {
          label: "ICAAP Compliance",
          value: autoKPIs.icaapCompliant ? "Pass" : "Breach",
          sub: `Ratio: ${formatPercent(autoKPIs.icaapRatio)}`,
          icon: Shield,
          iconBg: autoKPIs.icaapCompliant ? "bg-green-50" : "bg-red-50",
          iconColor: autoKPIs.icaapCompliant ? "text-green-600" : "text-red-600",
          valueColor: autoKPIs.icaapCompliant ? "text-green-600" : "text-red-600",
        },
        {
          label: "MC Tail VaR (P99.5)",
          value: formatCurrency(autoKPIs.mcP995VaR),
          sub: "Stochastic 99.5th percentile loss",
          icon: Zap,
          iconBg: "bg-violet-50",
          iconColor: "text-violet-600",
        },
        {
          label: "Physical EAL",
          value: formatCurrency(autoKPIs.physicalEAL),
          sub: "Expected annual loss from physical risks",
          icon: BarChart3,
          iconBg: "bg-cyan-50",
          iconColor: "text-cyan-600",
        },
        {
          label: "Transition VaR",
          value: formatCurrency(autoKPIs.transitionVaR),
          sub: "Aggregate transition risk exposure",
          icon: Activity,
          iconBg: "bg-amber-50",
          iconColor: "text-amber-600",
        },
      ]
    : [];

  return (
    <div className="space-y-3">
      {/* Manual Assessment KPIs */}
      <div>
        <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">Manual Assessment</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {manualCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="bg-white rounded-xl border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-8 h-8 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                    <Icon size={16} className={card.iconColor} />
                  </div>
                  <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">{card.label}</span>
                </div>
                <p className="text-2xl font-bold text-[#0f2f4a]">{card.value}</p>
                <p className="text-[10px] text-gray-400 mt-1">{card.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Auto-Calculated Engine KPIs */}
      <div>
        <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">Engine-Calculated (Phases 2–5)</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {autoKPIs ? (
            autoCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="bg-white rounded-xl border p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-8 h-8 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                      <Icon size={16} className={card.iconColor} />
                    </div>
                    <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">{card.label}</span>
                  </div>
                  <p className={`text-2xl font-bold ${card.valueColor || "text-[#0f2f4a]"}`}>{card.value}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{card.sub}</p>
                </div>
              );
            })
          ) : (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                    <span className="text-gray-300 text-xs">—</span>
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Pending</span>
                </div>
                <p className="text-2xl font-bold text-gray-300">—</p>
                <p className="text-[10px] text-gray-400 mt-1">Not yet calculated</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
