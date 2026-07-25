import type { Tier1Input, Tier1Result } from "../types";

export function calculateTier1(input: Tier1Input): Tier1Result {
  return {
    scope1CO2e: input.measuredCO2e || 0,
    metadata: {
      activityDate: input.activityDate,
      measuredCO2e: input.measuredCO2e,
      evidenceUrl: input.evidenceUrl,
    },
  };
}
