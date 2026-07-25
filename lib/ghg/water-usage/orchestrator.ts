import type { WaterInput, WaterResult } from "./types";
import { calculateTier1 } from "./calculators/tier1";
import { calculateTier2 } from "./calculators/tier2";
import { calculateTier3 } from "./calculators/tier3";

export async function calculateWaterUsage(input: WaterInput): Promise<WaterResult> {
  const base = { tier: input.tier, totalVolumeM3: 0, scope3CO2e: 0 };

  if (input.tier === "TIER_1" && input.tier1) {
    return calculateTier1(input.tier1);
  }

  if (input.tier === "TIER_2" && input.tier2) {
    return calculateTier2(input.tier2, input.efOverrides);
  }

  if (input.tier === "TIER_3" && input.tier3) {
    return calculateTier3(input.tier3, input.efOverrides);
  }

  return { ...base, tierBreakdown: {} };
}