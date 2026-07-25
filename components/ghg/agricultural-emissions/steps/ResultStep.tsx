"use client";

type Props = {
  result: any;
  onReset: () => void;
  onComplete: () => void;
};

export default function ResultStep({ result: r, onReset, onComplete }: Props) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-xl border border-green-200 bg-green-50 p-6">
        <div className="mb-2 flex items-center gap-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Agricultural Emissions — Scope 1</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.scope1CO2e.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 1</span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 flex-wrap">
          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Direct</span>}
          {r.tier === "TIER_2_LIVESTOCK" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Livestock</span>}
          {r.tier === "TIER_2_CROP" && <span className="inline-block rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-700">Tier 2 — Crop & Soil</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Area</span>}
          {r.tier === "TIER_4" && <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Tier 4 — Spend</span>}
          {r.highUncertainty && (
            <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">High Uncertainty</span>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
        <h3 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">Calculation Breakdown</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {r.tierBreakdown.entericCO2e > 0 && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Enteric (CH₄)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.entericCO2e.toFixed(4)}</p>
            </div>
          )}
          {r.tierBreakdown.manureCO2e > 0 && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Manure (CH₄)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.manureCO2e.toFixed(4)}</p>
            </div>
          )}
          {r.tierBreakdown.pathway && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Chemistry Pathway</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.pathway === "NITROGEN_N2O" ? "N₂O (Nitrogen)" : "CO₂ (Carbonate)"}</p>
            </div>
          )}
          {r.tierBreakdown.landFactor > 0 && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Land Factor</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.landFactor}</p>
            </div>
          )}
          {r.tierBreakdown.measuredCO2e > 0 && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Direct Entry</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.measuredCO2e} tCO₂e</p>
            </div>
          )}
          {r.tierBreakdown.estimatedHeadCount != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Est. Head Count</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.estimatedHeadCount.toFixed(0)}</p>
            </div>
          )}
          {r.tierBreakdown.estimatedMassKg != null && (
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Est. Mass (kg)</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.tierBreakdown.estimatedMassKg.toFixed(0)}</p>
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
