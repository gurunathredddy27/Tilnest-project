"use client";

import type { SolutionCalculationResult } from "@/lib/transition/solutions";

type Props = {
  result: SolutionCalculationResult;
  onReset: () => void;
  onComplete: () => void;
};

export default function ResultStep({ result, onReset, onComplete }: Props) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Adoption Impact Result</h2>
        <p className="mb-6 text-sm text-gray-500">Calculated emissions reduction based on your adoption input.</p>

        <div className="mb-6 grid grid-cols-2 gap-4">
          <div className="rounded-lg border p-4 text-center">
            <div className="text-xs text-gray-500">Annual Reduction</div>
            <div className="text-2xl font-bold text-[#007a5a]">{result.totalAnnualReductionTCO2e.toFixed(2)}</div>
            <div className="text-xs text-gray-400">tCO₂e / yr</div>
          </div>
          <div className="rounded-lg border p-4 text-center">
            <div className="text-xs text-gray-500">Total Reduction</div>
            <div className="text-2xl font-bold text-[#0f2f4a]">{result.totalReductionTCO2e.toFixed(2)}</div>
            <div className="text-xs text-gray-400">tCO₂e over {result.monthsActive} mo</div>
          </div>
        </div>

        {result.highUncertainty && (
          <div className="mb-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-700">
            Some solutions in this calculation have no effectiveness factor data — result may be incomplete.
          </div>
        )}

        {result.solutions.map((s, i) => (
          <div key={i} className="mb-3 rounded-lg border p-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-sm font-medium text-black">{s.solutionName}</div>
                <div className="text-xs text-gray-500">{s.sector} — {s.cluster}</div>
              </div>
              <span className="text-sm font-semibold text-[#007a5a]">{s.annualReductionTCO2e.toFixed(2)} tCO₂e/yr</span>
            </div>
            <div className="mt-1 text-xs text-gray-400">
              {s.adoptionUnits.toLocaleString()} {s.adoptionUnit} × {s.effectivenessTCO2ePerUnit?.toLocaleString() ?? "—"} {s.effectivenessUnit}
              {s.costUsdPerTCO2e != null && ` | $${s.costUsdPerTCO2e}/tCO₂e`}
            </div>
          </div>
        ))}

        <div className="mt-6 flex justify-between">
          <button onClick={onReset} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Add Another</button>
          <button onClick={onComplete} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm text-white">Done</button>
        </div>
      </div>
    </div>
  );
}
