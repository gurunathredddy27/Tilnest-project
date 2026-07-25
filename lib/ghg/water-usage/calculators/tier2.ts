import { efService } from "@/lib/ghg/ef-service";
import type { WaterTier2Input, WaterTier2Result } from "../types";
import { DEFAULT_SUPPLY_EF, DEFAULT_TREATMENT_EF } from "../constants";

export async function calculateTier2(
  input: WaterTier2Input,
  efOverrides?: Record<string, number>
): Promise<WaterTier2Result> {
  const supplyOverride = efOverrides?.["WATER_SUPPLY_EF"];
  const treatmentOverride = efOverrides?.["WATER_TREATMENT_EF"];

  const supplyEf = supplyOverride ?? (await efService.getFactor({ category: "WATER", subcategory: "SUPPLY", region: "GLOBAL" }))?.value ?? DEFAULT_SUPPLY_EF;
  const treatmentEf = treatmentOverride ?? (await efService.getFactor({ category: "WATER", subcategory: "TREATMENT", region: "GLOBAL" }))?.value ?? DEFAULT_TREATMENT_EF;

  const supplyCO2e = input.totalVolumeM3 * supplyEf;
  const discharged = input.waterDischargedM3 ?? input.totalVolumeM3 * 0.8;
  const treatmentCO2e = discharged * treatmentEf;
  const scope3CO2e = supplyCO2e + treatmentCO2e;

  return {
    scope3CO2e,
    totalVolumeM3: input.totalVolumeM3,
    tier: "TIER_2",
    supplyCO2e,
    treatmentCO2e,
    waterDischargedM3: discharged,
    tierBreakdown: { supply: supplyCO2e, treatment: treatmentCO2e },
  };
}