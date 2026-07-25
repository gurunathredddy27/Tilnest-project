import { WTT_FACTORS, TD_FACTORS } from "../constants";
import type { EnergyType } from "../types";
import { efService } from "@/lib/ghg/ef-service";

function getWttSubcategory(energyType: EnergyType): string {
  return energyType; // Same as the constant key
}

export async function calculateScope3(
  emissionsKgCO2e: number,
  energyType: EnergyType,
  efOverrides?: Record<string, number>
): Promise<{ scope3WTT: number; scope3TnD: number; totalScope3: number }> {
  const wttSubcategory = getWttSubcategory(energyType);
  const wttEmission = await efService.getFactor({ category: "FUEL_WTT", subcategory: wttSubcategory, region: "GLOBAL" });
  const tdEmission = await efService.getFactor({ category: "TD_LOSSES", subcategory: wttSubcategory, region: "GLOBAL" });

  const wttFactor = efOverrides?.["FUEL_WTT"] ?? wttEmission?.value ?? WTT_FACTORS[energyType] ?? 0.12;
  const tdFactor = efOverrides?.["TD_LOSSES"] ?? tdEmission?.value ?? TD_FACTORS[energyType] ?? 0;
  const scope3WTT = emissionsKgCO2e * wttFactor;
  const scope3TnD = emissionsKgCO2e * tdFactor;
  const totalScope3 = scope3WTT + scope3TnD;
  return { scope3WTT, scope3TnD, totalScope3 };
}
