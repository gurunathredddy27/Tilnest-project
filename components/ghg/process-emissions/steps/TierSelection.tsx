"use client";

import TierButton from "../TierButton";
import type { ProcessTier } from "@/lib/ghg/process-emissions";

type Props = {
  tier: ProcessTier | "";
  onSelect: (v: ProcessTier) => void;
  onBack: () => void;
};

export default function TierSelection({ tier, onSelect, onBack }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 1</span>
        </div>
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
        <p className="mb-4 text-sm text-gray-500">Choose data quality for this process emissions entry.</p>
        <div className="space-y-3">
          <TierButton
            value="TIER_1" label="Tier 1 — Direct Measurement (CEMS)"
            desc="Continuous Emissions Monitoring System — gas mass × GWP"
            selected={tier} onSelect={onSelect}
          />
          <TierButton
            value="TIER_2" label="Tier 2 — Material Balance"
            desc="Chemical stoichiometry with machine efficiency and molecular weight ratios. Audit-proof."
            selected={tier} onSelect={onSelect}
          />
          <TierButton
            value="TIER_3" label="Tier 3 — Production Intensity"
            desc="Output weight × industry emission factor × GWP"
            selected={tier} onSelect={onSelect}
          />
          <TierButton
            value="TIER_4" label="Tier 4 — Spend-Based"
            desc="Financial spend translated through Tier 2 pipeline. High uncertainty."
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
