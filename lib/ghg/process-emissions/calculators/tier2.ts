import type { Tier2Input, GasType } from "../types";
import { GWP as FALLBACK_GWP, MOLECULAR_WEIGHT_RATIO } from "../constants";
import { efService } from "@/lib/ghg/ef-service";

export type Tier2Result = {
  scope1CO2e: number;
  gasType: string;
  gwpUsed: number;
  effectiveInputKg: number;
  fractionReacted: number;
  molecularWeightRatio: number;
  abatementApplied: boolean;
  effectiveAbatementEfficiency: number;
  metadata: any;
};

export async function calculateTier2(input: Tier2Input, efOverrides?: Record<string, number>): Promise<Tier2Result> {
  const rawInput = input.inputWeightKg || 0;
  const purity = Math.min(Math.max(input.purityFraction || 0, 0), 1);
  const reacted = Math.min(Math.max(input.fractionReacted || 0, 0), 1);
  const mwRatio = MOLECULAR_WEIGHT_RATIO[input.gasType] || 0;

  const subcategory = `${input.gasType}_AR5`;
  const factor = await efService.getFactor({ category: "GWP", subcategory, region: "GLOBAL", gas: input.gasType });
  const gwp = efOverrides?.["GWP"] ?? factor?.value ?? (FALLBACK_GWP[input.gasType] || 1);

  const effectiveInputKg = rawInput * purity * reacted;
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
    effectiveInputKg,
    fractionReacted: reacted,
    molecularWeightRatio: mwRatio,
    abatementApplied,
    effectiveAbatementEfficiency: abatementEff,
    metadata: {
      materialType: input.materialType,
      inputWeightKg: rawInput,
      purityFraction: purity,
      fractionReacted: reacted,
      molecularWeightRatio: mwRatio,
      gasType: input.gasType,
      gwpUsed: gwp,
      hasAbatement: input.hasAbatement,
      abatementEfficiency: input.abatementEfficiency,
      abatementApplied,
      effectiveAbatementEfficiency: abatementEff,
      beforeAbatementCO2e: beforeAbatement,
      efSource: factor?.source ?? "hardcoded_fallback",
    },
  };
}
