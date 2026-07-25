"use client";

import { PROCESS_SECTOR_LABELS } from "@/lib/ghg/process-emissions";

type Props = {
  result: any;
  onReset: () => void;
  onComplete: () => void;
};

export default function ResultStep({ result: r, onReset, onComplete }: Props) {
  const sectorLabel = PROCESS_SECTOR_LABELS[r.sector] || r.sector;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-xl border border-green-200 bg-green-50 p-6">
        <div className="mb-2 flex items-center gap-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Process Emissions — Scope 1</h2>
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{sectorLabel}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.scope1CO2e.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 1</span>
          </div>
          <div className="rounded-lg bg-[#2d4a5f] p-4 text-white">
            <span className="text-3xl font-bold">{r.tierBreakdown.gwpUsed?.toFixed(3) || "—"}</span>
            <span className="ml-2 text-sm text-gray-300">GWP applied</span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 flex-wrap">
          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — CEMS</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Material Balance</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-700">Tier 3 — Production Intensity</span>}
          {r.tier === "TIER_4" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 4 — Spend-Based</span>}
          {r.hasAbatement && (
            <span className="inline-block rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
              Abatement: {(r.abatementEfficiency * 100).toFixed(0)}%
            </span>
          )}
          {r.highUncertainty && (
            <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">High Uncertainty</span>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
        <h3 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">Calculation Breakdown</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-3 text-center">
            <p className="text-xs text-gray-500">Gas Type</p>
            <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.gasType || "—"}</p>
          </div>
          {r.tierBreakdown.effectiveInputKg != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Effective Input (kg)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.effectiveInputKg.toFixed(1)}</p>
            </div>
          )}
          {r.tierBreakdown.estimatedInputWeightKg != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Est. Input (kg)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.estimatedInputWeightKg.toFixed(1)}</p>
            </div>
          )}
          {r.tierBreakdown.molecularWeightRatio != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Molecular Weight Ratio</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.molecularWeightRatio.toFixed(4)}</p>
            </div>
          )}
          {r.tierBreakdown.industryFactor != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Industry Factor</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.industryFactor}</p>
            </div>
          )}
          {r.tierBreakdown.marketPricePerTonne != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Market Price ($/t)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">${r.tierBreakdown.marketPricePerTonne}</p>
            </div>
          )}
          {r.tierBreakdown.abatementApplied && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Abatement Applied</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{(r.tierBreakdown.effectiveAbatementEfficiency * 100).toFixed(0)}%</p>
            </div>
          )}
        </div>
      </div>

      {r.highUncertainty && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">⚠ Spend-based (Tier 4) calculation — high uncertainty. The result is an estimate derived from financial data and average market prices.</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onReset} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
        <button onClick={onComplete} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back to Dashboard</button>
      </div>
    </div>
  );
}
