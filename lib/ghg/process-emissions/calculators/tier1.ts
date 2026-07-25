import type { Tier1Input, GasType, GwpVersion } from "../types";
import { getGwp, GWP as FALLBACK_GWP } from "../constants";
import { efService } from "@/lib/ghg/ef-service";

export type Tier1Result = {
  scope1CO2e: number;
  gasType: string;
  gwpUsed: number;
  inputMassKg: number;
  metadata: any;
};

function buildGwpSubcategory(gasType: GasType, version: GwpVersion): string {
  return `${gasType}_${version}`;
}

export async function calculateTier1(input: Tier1Input, efOverrides?: Record<string, number>): Promise<Tier1Result> {
  const rawMass = input.measuredMass || 0;
  const inputMassKg = input.massUnit === "TONNE" ? rawMass * 1000 : rawMass;

  const subcategory = buildGwpSubcategory(input.gasType, input.gwpVersion);
  const factor = await efService.getFactor({ category: "GWP", subcategory, region: "GLOBAL", gas: input.gasType });
  const gwp = efOverrides?.["GWP"] ?? factor?.value ?? getGwp(input.gasType, input.gwpVersion);

  const scope1CO2e = (inputMassKg * gwp) / 1000;

  return {
    scope1CO2e,
    gasType: input.gasType,
    gwpUsed: gwp,
    inputMassKg,
    metadata: {
      gasType: input.gasType,
      measuredMass: input.measuredMass,
      massUnit: input.massUnit,
      gwpVersion: input.gwpVersion,
      inputMassKg,
      gwpUsed: gwp,
      efSource: factor?.source ?? "hardcoded_fallback",
    },
  };
}
