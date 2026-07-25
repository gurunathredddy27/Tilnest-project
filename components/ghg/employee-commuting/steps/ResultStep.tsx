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
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Employee Commuting &amp; Teleworking — Scope 3, Cat 7</h2>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.scope3CO2e.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e Total</span>
          </div>
          <div className="rounded-lg bg-[#2d4a5f] p-4 text-white">
            <span className="text-3xl font-bold">{r.totalCommuteEmissions.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e Commute</span>
          </div>
          <div className="rounded-lg bg-[#2d4a5f] p-4 text-white">
            <span className="text-3xl font-bold">{r.totalWFHEmissions.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e WFH</span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2">
          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Employee Survey</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Regional Average</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — National Average</span>}
          {r.responseRateLow && (
            <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Low Response Rate</span>
          )}
        </div>
      </div>

      {r.employeeResults && r.employeeResults.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">Employee Breakdown</h3>
          <div className="max-h-80 overflow-y-auto space-y-2">
            {r.employeeResults.map((emp: any, idx: number) => (
              <div key={idx} className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-gray-400">Employee #{idx + 1}</span>
                    <p className="font-medium text-[#0f2f4a]">{emp.totalEmissions.toFixed(4)} tCO₂e</p>
                  </div>
                  {emp.commuteEmissions > 0 && (
                    <div>
                      <span className="text-gray-400">Commute</span>
                      <p className="font-medium text-[#0f2f4a]">{emp.commuteEmissions.toFixed(4)}</p>
                    </div>
                  )}
                  {emp.wfhEmissions > 0 && (
                    <div>
                      <span className="text-gray-400">WFH</span>
                      <p className="font-medium text-[#0f2f4a]">{emp.wfhEmissions.toFixed(4)}</p>
                    </div>
                  )}
                  {emp.wfhHeatingEmissions > 0 && (
                    <div>
                      <span className="text-gray-400">WFH Heating</span>
                      <p className="font-medium text-[#0f2f4a]">{emp.wfhHeatingEmissions.toFixed(4)}</p>
                    </div>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-gray-400">
                  <span>Mode: {emp.metadata?.transportMode || "N/A"}</span>
                  <span>Distance: {emp.metadata?.oneWayDistanceKm || 0} km</span>
                  <span>Grid EF: {emp.metadata?.gridEF?.toFixed(3) || "N/A"} kgCO₂/kWh</span>
                  {emp.metadata?.homePostcode && <span>Postcode: {emp.metadata.homePostcode}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {r.tier === "TIER_2" && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
          <h3 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">Regional Breakdown</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Region</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.region?.replace("_", " ")}</p>
            </div>
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Avg Commute Distance</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.regionalAvgDistanceKm ?? "--"} km</p>
            </div>
          </div>
          {r.modalSplit && (
            <div className="mt-3">
              <p className="mb-2 text-xs font-medium text-gray-500">Modal Split</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(r.modalSplit as Record<string, number>).filter(([, v]) => v > 0).map(([mode, share]) => (
                  <span key={mode} className="rounded bg-white px-2 py-1 text-xs text-[#0f2f4a]">
                    {mode}: {(Number(share) * 100).toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {r.tier === "TIER_3" && (
        <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
          <h3 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">National Average Estimate</h3>
          <div className="rounded-lg bg-white p-3 text-center">
            <p className="text-xs text-gray-500">National Avg EF per FTE</p>
            <p className="text-lg font-bold text-[#0f2f4a]">{r.nationalAverageEF?.toFixed(4)} tCO₂e</p>
          </div>
          <div className="mt-3 rounded-lg bg-yellow-100 p-3">
            <p className="text-xs text-yellow-700">⚠ National average — high uncertainty. Consider upgrading to Tier 2 or Tier 1 for more accurate results.</p>
          </div>
        </div>
      )}

      {r.responseRateLow && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-700">Low sample size. Your response rate is below the 15% threshold. An auditor may require you to use Tier 2 Regional Averages instead.</p>
          <p className="mt-1 text-xs text-red-600">Response rate: {r.responseRate != null ? (r.responseRate * 100).toFixed(1) : "?"}% · Extrapolation factor: {r.extrapolationFactor?.toFixed(2)}x applied.</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onReset} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
        <button onClick={onComplete} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back to Dashboard</button>
      </div>
    </div>
  );
}
