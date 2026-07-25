import type { WaterTier1Input, WaterTier1Result } from "../types";

export function calculateTier1(input: WaterTier1Input): WaterTier1Result {
  const scope3CO2e = input.providerReportedCO2e ?? 0;
  return {
    scope3CO2e,
    totalVolumeM3: input.totalVolumeM3,
    tier: "TIER_1",
    providerName: input.providerName,
    providerReportedCO2e: scope3CO2e,
    tierBreakdown: { providerReported: scope3CO2e },
  };
}