import type { Tier3Input, GasType } from "../types";
import { GWP as FALLBACK_GWP, INDUSTRY_FACTOR as FALLBACK_INDUSTRY_FACTOR } from "../constants";
import { efService } from "@/lib/ghg/ef-service";

export type Tier3Result = {
  scope1CO2e: number;
  gasType: string;
  gwpUsed: number;
  industryFactor: number;
  abatementApplied: boolean;
  effectiveAbatementEfficiency: number;
  metadata: any;
};

export async function calculateTier3(input: Tier3Input, sector: string, efOverrides?: Record<string, number>): Promise<Tier3Result> {
  const outputKg = input.outputWeightKg || 0;
  const outputTonnes = outputKg / 1000;

  const [gwpFactor, industryFactor] = await Promise.all([
    efService.getFactor({ category: "GWP", subcategory: `${input.gasType}_AR5`, region: "GLOBAL", gas: input.gasType }),
    efService.getFactor({ category: "INDUSTRIAL_PROCESS", subcategory: sector, region: "GLOBAL", gas: "CO2e" }),
  ]);

  const gwp = efOverrides?.["GWP"] ?? gwpFactor?.value ?? (FALLBACK_GWP[input.gasType] || 1);
  const factor = efOverrides?.["INDUSTRIAL_PROCESS"] ?? industryFactor?.value ?? (FALLBACK_INDUSTRY_FACTOR[sector] || 0);

  const beforeAbatement = outputTonnes * factor * gwp;

  const abatementApplied = input.hasAbatement && (input.abatementEfficiency || 0) > 0;
  const abatementEff = abatementApplied
    ? Math.min(Math.max(input.abatementEfficiency || 0, 0), 100) / 100
    : 0;

  const scope1CO2e = beforeAbatement * (1 - abatementEff);

  return {
    scope1CO2e,
    gasType: input.gasType,
    gwpUsed: gwp,
    industryFactor: factor,
    abatementApplied,
    effectiveAbatementEfficiency: abatementEff,
    metadata: {
      sector,
      productType: input.productType,
      outputWeightKg: outputKg,
      outputTonnes,
      industryFactor: factor,
      gasType: input.gasType,
      gwpUsed: gwp,
      hasAbatement: input.hasAbatement,
      abatementEfficiency: input.abatementEfficiency,
      abatementApplied,
      effectiveAbatementEfficiency: abatementEff,
      beforeAbatementCO2e: beforeAbatement,
      efSource: gwpFactor?.source ?? industryFactor?.source ?? "hardcoded_fallback",
    },
  };
}
