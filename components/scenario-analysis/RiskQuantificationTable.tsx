"use client";

import { useState, useCallback, useMemo } from "react";
import type {
  TransitionRisk,
  RiskQuantification,
  TimeHorizonLabel,
  Likelihood,
  Severity,
  RiskLevel,
  TimeHorizon,
} from "@/lib/ghg/scenario-analysis/types";
import {

  LIKELIHOOD_OPTIONS,
  SEVERITY_OPTIONS,
  LIKELIHOOD_COLORS,
  SEVERITY_COLORS,
  RISK_LEVEL_COLORS,
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
  computeRiskLevel,
  computeExpectedImpact,
  getTimeHorizonLabel,
  getTimeHorizonYears,
} from "@/lib/ghg/scenario-analysis/constants";
import RiskQuantificationModal from "./RiskQuantificationModal";
import { Pencil, DollarSign, AlertTriangle, BarChart3, Target, TrendingUp } from "lucide-react";

type Props = {
  materialRisks: TransitionRisk[];
  quantifications: RiskQuantification[];
  timeHorizons?: TimeHorizon[];
  company: string;
  financialYear: string;
  onQuantChange: (q: RiskQuantification) => void;
};

const HORIZON_ORDER: TimeHorizonLabel[] = ["SHORT", "MEDIUM", "LONG"];

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1e15) return `${sign}$${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  if (val === 0) return "—";
  return `${sign}$${abs.toLocaleString()}`;
}

function HorizonRatingPill({
  horizonKey,
  label,
  quant,
  timeHorizons,
}: {
  horizonKey: TimeHorizonLabel;
  label: string;
  quant?: RiskQuantification;
  timeHorizons?: TimeHorizon[];
}) {
  const h = quant?.horizons[horizonKey];
  const hasBoth = h?.likelihood && h?.severity;
  const riskLevel = hasBoth ? computeRiskLevel(h!.likelihood as Likelihood, h!.severity as Severity) : null;
  const rl = riskLevel ? RISK_LEVEL_COLORS[riskLevel] : null;
  const impact = quant ? computeExpectedImpact(quant.horizons[horizonKey]) : null;

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[9px] text-gray-400 font-medium uppercase">{getTimeHorizonLabel(horizonKey, timeHorizons)}</span>
      {rl ? (
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${rl.bg} ${rl.text}`}>
          {rl.label}
        </span>
      ) : (
        <span className="text-[10px] text-gray-300 italic">N/A</span>
      )}
      {impact && (
        <span className="text-[9px] text-gray-500">
          {impact.min === impact.max ? formatCurrency(impact.min) : `${formatCurrency(impact.min)}–${formatCurrency(impact.max)}`}
        </span>
      )}
    </div>
  );
}

export default function RiskQuantificationTable({
  materialRisks,
  quantifications,
  timeHorizons,
  company,
  financialYear,
  onQuantChange,
}: Props) {
  const [editingRisk, setEditingRisk] = useState<TransitionRisk | null>(null);

  const getQuant = useCallback(
    (riskId: string) => quantifications.find((q) => q.riskId === riskId),
    [quantifications]
  );

  const assessedCount = useMemo(() => {
    return quantifications.filter((q) =>
      HORIZON_ORDER.some((h) => q.horizons[h].likelihood && q.horizons[h].severity)
    ).length;
  }, [quantifications]);

  const totalMaxExposure = useMemo(() => {
    return quantifications.reduce((sum, q) => {
      let max = 0;
      HORIZON_ORDER.forEach((h) => {
        const imp = computeExpectedImpact(q.horizons[h]);
        if (imp) max += imp.max;
      });
      return sum + max;
    }, 0);
  }, [quantifications]);

  const avgRiskRating = useMemo(() => {
    const scores: number[] = [];
    quantifications.forEach((q) => {
      HORIZON_ORDER.forEach((h) => {
        const Hz = q.horizons[h];
        if (Hz.likelihood && Hz.severity) {
          const lkScore: Record<string, number> = { RARE: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, ALMOST_CERTAIN: 5 };
          const svScore: Record<string, number> = { INSIGNIFICANT: 1, MINOR: 2, MODERATE: 3, MAJOR: 4, SEVERE: 5 };
          scores.push((lkScore[Hz.likelihood] || 0) * (svScore[Hz.severity] || 0));
        }
      });
    });
    if (scores.length === 0) return 0;
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  }, [quantifications]);

  const totalExpectedImpact = useMemo(() => {
    return quantifications.reduce((sum, q) => {
      let total = 0;
      HORIZON_ORDER.forEach((h) => {
        const imp = computeExpectedImpact(q.horizons[h]);
        if (imp) total += imp.min;
      });
      return sum + total;
    }, 0);
  }, [quantifications]);

  const getRiskLevelForCard = useCallback((q: RiskQuantification): { level: RiskLevel; label: string; bg: string; text: string } | null => {
    const scores: { lk: Likelihood; sv: Severity }[] = [];
    HORIZON_ORDER.forEach((h) => {
      const Hz = q.horizons[h];
      if (Hz.likelihood && Hz.severity) {
        scores.push({ lk: Hz.likelihood as Likelihood, sv: Hz.severity as Severity });
      }
    });
    if (scores.length === 0) return null;
    const worst = scores.reduce((worst, s) => {
      const sScore = { RARE: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, ALMOST_CERTAIN: 5 }[s.lk] * { INSIGNIFICANT: 1, MINOR: 2, MODERATE: 3, MAJOR: 4, SEVERE: 5 }[s.sv];
      const wScore = { RARE: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, ALMOST_CERTAIN: 5 }[worst.lk] * { INSIGNIFICANT: 1, MINOR: 2, MODERATE: 3, MAJOR: 4, SEVERE: 5 }[worst.sv];
      return sScore >= wScore ? s : worst;
    });
    const level = computeRiskLevel(worst.lk, worst.sv);
    const rl = RISK_LEVEL_COLORS[level];
    return { level, label: rl.label, bg: rl.bg, text: rl.text };
  }, []);

  const getFinancialSummary = useCallback((q: RiskQuantification): string => {
    const impacts: number[] = [];
    HORIZON_ORDER.forEach((h) => {
      const imp = computeExpectedImpact(q.horizons[h]);
      if (imp) impacts.push(imp.min);
    });
    if (impacts.length === 0) return "—";
    const total = impacts.reduce((a, b) => a + b, 0);
    return formatCurrency(total);
  }, []);

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#007a5a]/10 flex items-center justify-center">
              <AlertTriangle size={16} className="text-[#007a5a]" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Material Risks</span>
          </div>
          <p className="text-2xl font-bold text-[#0f2f4a]">{materialRisks.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Target size={16} className="text-blue-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Assessed Risks</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{assessedCount}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <DollarSign size={16} className="text-amber-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total Max Exposure</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalMaxExposure)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
              <BarChart3 size={16} className="text-purple-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Avg Risk Rating</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{avgRiskRating > 0 ? avgRiskRating.toFixed(1) : "—"}</p>
          <p className="text-[9px] text-gray-400 mt-0.5">out of 25</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <TrendingUp size={16} className="text-green-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total Expected Impact</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalExpectedImpact)}</p>
        </div>
      </div>

      {/* Risk Cards */}
      {materialRisks.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center">
          <AlertTriangle size={24} className="text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-400">No material risks selected.</p>
          <p className="text-xs text-gray-400 mt-1">Move risks to the Material zone in the Risk Library tab first.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {materialRisks.map((risk) => {
            const quant = getQuant(risk.riskId);
            const catColor = TRANSITION_RISK_CATEGORY_COLORS[risk.category];
            const overallRisk = quant ? getRiskLevelForCard(quant) : null;
            const finSummary = quant ? getFinancialSummary(quant) : "—";
            const isAssessed = quant ? HORIZON_ORDER.some((h) => quant.horizons[h].likelihood && quant.horizons[h].severity) : false;

            return (
              <div
                key={risk.riskId}
                className={`bg-white rounded-xl border transition-all hover:shadow-md ${
                  overallRisk ? `border-l-4 ${
                    overallRisk.level === "VERY_HIGH" ? "border-l-red-500" :
                    overallRisk.level === "HIGH" ? "border-l-orange-500" :
                    overallRisk.level === "MEDIUM" ? "border-l-amber-500" : "border-l-green-500"
                  }` : ""
                }`}
              >
                <div className="flex items-center gap-6 p-5">
                  {/* Risk Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                        {TRANSITION_RISK_CATEGORY_LABELS[risk.category]}
                      </span>
                      {risk.isCustom && (
                        <span className="rounded-full px-1.5 py-0.5 text-[9px] font-medium bg-gray-100 text-gray-500">
                          Custom
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#0f2f4a] leading-tight">{risk.name}</p>
                    <p className="text-[10px] text-gray-400 mt-1 line-clamp-1">{risk.description}</p>

                    {/* Overall Financial Summary */}
                    <div className="flex items-center gap-4 mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <DollarSign size={12} className="text-gray-400" />
                        <span className="text-[10px] text-gray-500">Total Expected:</span>
                        <span className="text-[11px] font-semibold text-[#0f2f4a]">{finSummary}</span>
                      </div>
                      {overallRisk && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-gray-500">Overall:</span>
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${overallRisk.bg} ${overallRisk.text}`}>
                            {overallRisk.label}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Horizon Ratings */}
                  <div className="flex items-center gap-6 shrink-0">
                    {HORIZON_ORDER.map((hKey) => (
                      <HorizonRatingPill
                        key={hKey}
                        horizonKey={hKey}
                        label={getTimeHorizonLabel(hKey, timeHorizons)}
                        quant={quant}
                        timeHorizons={timeHorizons}
                      />
                    ))}
                  </div>

                  {/* Edit Button */}
                  <button
                    onClick={() => setEditingRisk(risk)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                      isAssessed
                        ? "bg-[#007a5a]/[0.08] text-[#007a5a] hover:bg-[#007a5a]/[0.15]"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    <Pencil size={13} />
                    Edit Analysis
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {editingRisk && (
        <RiskQuantificationModal
          risk={editingRisk}
          existing={getQuant(editingRisk.riskId)}
          timeHorizons={timeHorizons}
          onSave={(q) => {
            onQuantChange(q);
            setEditingRisk(null);
          }}
          onClose={() => setEditingRisk(null)}
        />
      )}
    </div>
  );
}
