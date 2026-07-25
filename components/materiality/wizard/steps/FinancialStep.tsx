"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import type {
  IRORegisterEntry,
  FinancialEntry,
  FinancialTier,
  QualitativeImpact,
  MaterialityApproach,
} from "@/lib/materiality";
import {
  FINANCIAL_TIER_OPTIONS,
  QUALITATIVE_IMPACT_OPTIONS,
  REVENUE_IMPACT_BANDS,
  PROBABILITY_BANDS,
  computeNormalizedRating,
} from "@/lib/materiality";
import StepFooter from "../widgets/StepFooter";

let fnCounter = 0;
const nextFnId = () => `fn_${Date.now()}_${fnCounter++}`;

type Props = {
  approach: MaterialityApproach;
  iroEntries: IRORegisterEntry[];
  financialEntries: FinancialEntry[];
  onFinancialEntriesChange: (entries: FinancialEntry[]) => void;
  onContinue: () => void;
  onBack: () => void;
  isFirstStep: boolean;
};

function RatingBadge({ rating }: { rating?: "LOW" | "MEDIUM" | "HIGH" }) {
  if (!rating) return <span className="text-xs text-gray-400">—</span>;
  const colors: Record<string, string> = {
    LOW: "text-green-700 bg-green-50 border-green-200",
    MEDIUM: "text-amber-700 bg-amber-50 border-amber-200",
    HIGH: "text-red-700 bg-red-50 border-red-200",
  };
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${colors[rating]}`}>
      {rating}
    </span>
  );
}

export default function FinancialStep({
  approach,
  iroEntries,
  financialEntries,
  onFinancialEntriesChange,
  onContinue,
  onBack,
  isFirstStep,
}: Props) {
  // Hide entirely for SINGLE_IMPACT approach
  if (approach === "SINGLE_IMPACT") {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
        <p className="text-sm text-gray-500">
          Financial risk modeling is not available when <strong>Impact Materiality Only</strong> is selected.
        </p>
        <button
          onClick={onContinue}
          className="mt-6 bg-[#0B8F72] text-white rounded-lg px-4 py-1.5 text-sm font-medium hover:bg-[#0B8F72]/90 transition-colors"
        >
          Continue to Results
        </button>
      </div>
    );
  }

  // Seed entries from IRO register
  useEffect(() => {
    if (financialEntries.length === 0 && iroEntries.length > 0) {
      onFinancialEntriesChange(
        iroEntries.map((iro) => ({
          id: nextFnId(),
          topicId: iro.topicId,
          topicLabel: iro.topicLabel,
          topicSegment: iro.topicSegment,
          tier: "TIER_1" as FinancialTier,
          qualitativeImpact: "MEDIUM" as QualitativeImpact,
        }))
      );
    }
  }, [iroEntries, financialEntries.length, onFinancialEntriesChange]);

  const updateEntry = useCallback(
    (id: string, patch: Partial<FinancialEntry>) => {
      onFinancialEntriesChange(
        financialEntries.map((e) => (e.id === id ? { ...e, ...patch } : e))
      );
    },
    [financialEntries, onFinancialEntriesChange]
  );

  const computedEntries = useMemo(
    () =>
      financialEntries.map((e) => {
        const { score, rating } = computeNormalizedRating(e);
        return { ...e, normalizedScore: score, normalizedRating: rating } as FinancialEntry;
      }),
    [financialEntries]
  );

  const summary = useMemo(() => {
    const high = computedEntries.filter((e) => e.normalizedRating === "HIGH").length;
    const medium = computedEntries.filter((e) => e.normalizedRating === "MEDIUM").length;
    const low = computedEntries.filter((e) => e.normalizedRating === "LOW").length;
    return { high, medium, low };
  }, [computedEntries]);

  if (iroEntries.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
        <p className="text-gray-500">No IRO entries defined. Complete the IRO Register first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#0F2F4A]">Financial Uncertainty Modeler</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Quantify financial risks for each topic using your current data maturity.
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-green-700">{summary.low}</p>
          <p className="text-[11px] text-green-600 font-medium">Low Risk</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-amber-700">{summary.medium}</p>
          <p className="text-[11px] text-amber-600 font-medium">Medium Risk</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-red-700">{summary.high}</p>
          <p className="text-[11px] text-red-600 font-medium">High Risk</p>
        </div>
      </div>

      {/* Topics table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left text-xs font-semibold text-gray-600 uppercase px-3 py-2">Topic</th>
              <th className="text-left text-xs font-semibold text-gray-600 uppercase px-3 py-2">Segment</th>
              <th className="text-left text-xs font-semibold text-gray-600 uppercase px-3 py-2">Tier</th>
              <th className="text-left text-xs font-semibold text-gray-600 uppercase px-3 py-2">Input</th>
              <th className="text-center text-xs font-semibold text-gray-600 uppercase px-3 py-2">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {computedEntries.map((entry) => (
              <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-3 py-2">
                  <p className="text-xs font-medium text-black">{entry.topicLabel}</p>
                </td>
                <td className="px-3 py-2">
                  <span className="text-xs text-gray-500 capitalize">
                    {entry.topicSegment.replace(/_/g, " ").toLowerCase()}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <select
                    value={entry.tier}
                    onChange={(e) => {
                      const newTier = e.target.value as FinancialTier;
                      const patch: Partial<FinancialEntry> = { tier: newTier };
                      if (newTier === "TIER_1") patch.qualitativeImpact = "MEDIUM";
                      else if (newTier === "TIER_2") {
                        patch.revenueImpactBand = "5_10";
                        patch.probabilityBand = "25_50";
                      } else if (newTier === "TIER_3") {
                        patch.minDollarImpact = 0;
                        patch.maxDollarImpact = 50000;
                      }
                      updateEntry(entry.id, patch);
                    }}
                    className="text-[11px] border border-gray-300 rounded-md px-2 py-1 bg-white text-black focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                  >
                    {FINANCIAL_TIER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  {entry.tier === "TIER_1" && (
                    <select
                      value={entry.qualitativeImpact}
                      onChange={(e) =>
                        updateEntry(entry.id, { qualitativeImpact: e.target.value as QualitativeImpact })
                      }
                      className="text-[11px] border border-gray-300 rounded-md px-2 py-1 bg-white text-black focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                    >
                      {QUALITATIVE_IMPACT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {entry.tier === "TIER_2" && (
                    <div className="flex items-center gap-2">
                      <select
                        value={entry.revenueImpactBand}
                        onChange={(e) => updateEntry(entry.id, { revenueImpactBand: e.target.value })}
                        className="text-[11px] border border-gray-300 rounded-md px-2 py-1 bg-white text-black focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                      >
                        {REVENUE_IMPACT_BANDS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-gray-400">&times;</span>
                      <select
                        value={entry.probabilityBand}
                        onChange={(e) => updateEntry(entry.id, { probabilityBand: e.target.value })}
                        className="text-[11px] border border-gray-300 rounded-md px-2 py-1 bg-white text-black focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                      >
                        {PROBABILITY_BANDS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {entry.tier === "TIER_3" && (
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">$</span>
                        <input
                          type="number"
                          min={0}
                          value={entry.minDollarImpact ?? 0}
                          onChange={(e) =>
                            updateEntry(entry.id, { minDollarImpact: Number(e.target.value) })
                          }
                          placeholder="Min"
                          className="w-24 text-xs border border-gray-300 rounded-lg pl-5 pr-2 py-1.5 bg-white text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                        />
                      </div>
                      <span className="text-xs text-gray-400">to</span>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">$</span>
                        <input
                          type="number"
                          min={0}
                          value={entry.maxDollarImpact ?? 0}
                          onChange={(e) =>
                            updateEntry(entry.id, { maxDollarImpact: Number(e.target.value) })
                          }
                          placeholder="Max"
                          className="w-24 text-xs border border-gray-300 rounded-lg pl-5 pr-2 py-1.5 bg-white text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 text-center">
                  <RatingBadge rating={entry.normalizedRating} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Continue button */}
      <StepFooter
        onBack={onBack}
        onContinue={onContinue}
        isFirstStep={isFirstStep}
        continueLabel="Continue to Results"
      />
    </div>
  );
}
