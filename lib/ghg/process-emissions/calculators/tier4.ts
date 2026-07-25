import type { Tier4Input, GasType } from "../types";
import { GWP as FALLBACK_GWP, MOLECULAR_WEIGHT_RATIO, AVERAGE_MARKET_PRICE_PER_TONNE } from "../constants";
import { efService } from "@/lib/ghg/ef-service";

export type Tier4Result = {
  scope1CO2e: number;
  gasType: string;
  gwpUsed: number;
  estimatedInputWeightKg: number;
  estimatedInputWeightTonnes: number;
  marketPricePerTonne: number;
  abatementApplied: boolean;
  effectiveAbatementEfficiency: number;
  highUncertainty: boolean;
  metadata: any;
};

export async function calculateTier4(input: Tier4Input, efOverrides?: Record<string, number>): Promise<Tier4Result> {
  const spend = input.financialSpend || 0;
  const materialKey = input.materialType.toUpperCase().replace(/ /g, "_");
  const pricePerTonne = AVERAGE_MARKET_PRICE_PER_TONNE[materialKey] || 100;
  const estimatedTonnes = pricePerTonne > 0 ? spend / pricePerTonne : 0;
  const estimatedKg = estimatedTonnes * 1000;

  const mwRatio = MOLECULAR_WEIGHT_RATIO[input.gasType] || 0;

  const subcategory = `${input.gasType}_AR5`;
  const factor = await efService.getFactor({ category: "GWP", subcategory, region: "GLOBAL", gas: input.gasType });
  const gwp = efOverrides?.["GWP"] ?? factor?.value ?? (FALLBACK_GWP[input.gasType] || 1);

  const effectiveInputKg = estimatedKg;
  const beforeAbatement = effectiveInputKg * mwRatio * gwp;

  const abatementApplied = input.hasAbatement && (input.abatementEfficiency || 0) > 0;
  const abatementEff = abatementApplied
    ? Math.min(Math.max(input.abatementEfficiency || 0, 0), 100) / 100
    : 0;

  const scope1CO2e = (beforeAbatement * (1 - abatementEff)) / 1000;

  return {
    scope1CO2e,
    gasType: input.gasType,
    gwpUsed: gwp,
    estimatedInputWeightKg: estimatedKg,
    estimatedInputWeightTonnes: estimatedTonnes,
    marketPricePerTonne: pricePerTonne,
    abatementApplied,
    effectiveAbatementEfficiency: abatementEff,
    highUncertainty: true,
    metadata: {
      materialType: input.materialType,
      financialSpend: spend,
      currency: input.currency,
      marketPricePerTonne: pricePerTonne,
      estimatedInputWeightKg: estimatedKg,
      estimatedInputWeightTonnes: estimatedTonnes,
      gasType: input.gasType,
      gwpUsed: gwp,
      molecularWeightRatio: mwRatio,
      hasAbatement: input.hasAbatement,
      abatementEfficiency: input.abatementEfficiency,
      abatementApplied,
      effectiveAbatementEfficiency: abatementEff,
      beforeAbatementCO2e: beforeAbatement,
      highUncertainty: true,
      efSource: factor?.source ?? "hardcoded_fallback",
    },
  };
}
