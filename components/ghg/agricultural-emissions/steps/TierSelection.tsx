"use client";

import TierButton from "../TierButton";
import { TIER_LABELS, TIER_DESCRIPTIONS } from "@/lib/ghg/agricultural-emissions";
import type { AgriculturalTier } from "@/lib/ghg/agricultural-emissions";

type Props = {
  tier: string;
  onSelect: (v: AgriculturalTier) => void;
  onBack: () => void;
};

const TIERS: AgriculturalTier[] = ["TIER_1", "TIER_2_LIVESTOCK", "TIER_2_CROP", "TIER_3", "TIER_4"];

export default function TierSelection({ tier, onSelect, onBack }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 1</span>
        </div>
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Data Quality Tier</h2>
        <p className="mb-4 text-sm text-gray-500">Choose how you want to calculate agricultural emissions.</p>

        {tier === "TIER_4" && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3">
            <p className="text-sm font-medium text-red-700">WARNING: Using financial data for Scope 1 Direct Emissions does not meet standard GHG Protocol compliance. Use only for internal screening.</p>
          </div>
        )}

        <div className="space-y-3">
          {TIERS.map((t) => (
            <TierButton
              key={t}
              value={t}
              label={TIER_LABELS[t]}
              desc={TIER_DESCRIPTIONS[t]}
              selected={tier}
              onSelect={(v: AgriculturalTier) => onSelect(v)}
            />
          ))}
        </div>
        <div className="mt-6 flex justify-between">
          <button onClick={onBack} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
        </div>
      </div>
    </div>
  );
}
