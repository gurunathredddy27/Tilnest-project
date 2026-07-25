"use client";

import TierButton from "../TierButton";
import type { CommutingTier } from "@/lib/ghg/employee-commuting";

type Props = {
  tier: CommutingTier | "";
  onSelect: (tier: CommutingTier) => void;
  onBack: () => void;
};

export default function TierSelection({ tier, onSelect, onBack }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 3, Cat 7</span>
        </div>
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
        <p className="mb-4 text-sm text-gray-500">Choose data quality for this assessment.</p>
        <div className="space-y-3">
          <TierButton
            value="TIER_1" label="Tier 1 — Employee Survey"
            desc="Individual survey data with WTW emission factors (SBTi-compliant). Includes EcoAct WFH Splitter for homeworking emissions and extrapolation firewall."
            selected={tier} onSelect={onSelect}
          />
          <TierButton
            value="TIER_2" label="Tier 2 — Regional Average"
            desc="Regional census-based modal splits, average commute distances, and WFH assumptions. Moderate data quality."
            selected={tier} onSelect={onSelect}
          />
          <TierButton
            value="TIER_3" label="Tier 3 — National Average"
            desc="National per-FTE emission factors for commuting and WFH. Highest uncertainty, lowest effort."
            selected={tier} onSelect={onSelect}
          />
        </div>
        <div className="mt-6 flex justify-between">
          <button onClick={onBack} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
        </div>
      </div>
    </div>
  );
}
