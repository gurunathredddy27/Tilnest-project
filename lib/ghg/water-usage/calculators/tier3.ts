import { efService } from "@/lib/ghg/ef-service";
import type { WaterTier3Input, WaterTier3Result } from "../types";
import { DEFAULT_EEIO_WATER, INFLATION_INDICES } from "../constants";

export async function calculateTier3(
  input: WaterTier3Input,
  efOverrides?: Record<string, number>
): Promise<WaterTier3Result> {
  const eeioOverride = efOverrides?.["EEIO_WATER"];

  const eeioEf = eeioOverride ?? (await efService.getFactor({ category: "EEIO", subcategory: "WATER_SEWER", region: "GLOBAL" }))?.value ?? DEFAULT_EEIO_WATER;

  const year = new Date().getFullYear();
  const inflationAdj = INFLATION_INDICES[year] ?? 1.0;
  const annualisedSpend = (input.totalSpend / (input.spendPeriodMonths || 12)) * 12;
  const deflatedSpend = annualisedSpend / inflationAdj;
  const scope3CO2e = deflatedSpend * eeioEf;

  return {
    scope3CO2e,
    totalVolumeM3: 0,
    tier: "TIER_3",
    eeioEmissionFactor: eeioEf,
    deflatedSpend,
    tierBreakdown: { eeio: scope3CO2e },
  };
}