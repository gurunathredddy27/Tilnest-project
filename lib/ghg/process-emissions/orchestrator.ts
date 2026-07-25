import type { ProcessEmissionsInput, ProcessEmissionsResult, RoutingDestination } from "./types";
import { calculateTier1 } from "./calculators/tier1";
import { calculateTier2 } from "./calculators/tier2";
import { calculateTier3 } from "./calculators/tier3";
import { calculateTier4 } from "./calculators/tier4";

export async function calculateProcessEmissions(input: ProcessEmissionsInput): Promise<ProcessEmissionsResult> {
  const dest: RoutingDestination = "SCOPE_1";
  const pr = Math.max(0, Math.min(12, input.monthsActive || 12)) / 12;

  let hasAbatement = false;
  let abatementEfficiency = 0;
  let highUncertainty = false;
  let scope1CO2e = 0;
  let tierBreakdown: any = {};

  if (input.tier === "TIER_1" && input.tier1) {
    const result = await calculateTier1(input.tier1, input.efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      gasType: input.tier1.gasType,
      gwpUsed: result.gwpUsed,
      abatementApplied: false,
      effectiveAbatementEfficiency: 0,
    };
  }

  if (input.tier === "TIER_2" && input.tier2) {
    const result = await calculateTier2(input.tier2, input.efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    hasAbatement = result.abatementApplied;
    abatementEfficiency = result.effectiveAbatementEfficiency;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      gasType: input.tier2.gasType,
      gwpUsed: result.gwpUsed,
      fractionReacted: result.fractionReacted,
      molecularWeightRatio: result.molecularWeightRatio,
      effectiveInputKg: result.effectiveInputKg,
      abatementApplied: result.abatementApplied,
      effectiveAbatementEfficiency: result.effectiveAbatementEfficiency,
    };
  }

  if (input.tier === "TIER_3" && input.tier3) {
    const result = await calculateTier3(input.tier3, input.sector, input.efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    hasAbatement = result.abatementApplied;
    abatementEfficiency = result.effectiveAbatementEfficiency;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      gasType: input.tier3.gasType,
      gwpUsed: result.gwpUsed,
      industryFactor: result.industryFactor,
      abatementApplied: result.abatementApplied,
      effectiveAbatementEfficiency: result.effectiveAbatementEfficiency,
    };
  }

  if (input.tier === "TIER_4" && input.tier4) {
    const result = await calculateTier4(input.tier4, input.efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    hasAbatement = result.abatementApplied;
    abatementEfficiency = result.effectiveAbatementEfficiency;
    highUncertainty = result.highUncertainty;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      gasType: input.tier4.gasType,
      gwpUsed: result.gwpUsed,
      estimatedInputWeightKg: result.estimatedInputWeightKg,
      marketPricePerTonne: result.marketPricePerTonne,
      abatementApplied: result.abatementApplied,
      effectiveAbatementEfficiency: result.effectiveAbatementEfficiency,
    };
  }

  return {
    routingDestination: dest,
    sector: input.sector,
    tier: input.tier,
    scope1CO2e,
    monthsActive: input.monthsActive || 12,
    prorationMultiplier: pr,
    hasAbatement,
    abatementEfficiency,
    highUncertainty,
    efMetadata: input.efMetadata,
    tierBreakdown,
    metadata: {
      sector: input.sector,
      tier: input.tier,
      monthsActive: input.monthsActive || 12,
      prorationMultiplier: pr,
      hasAbatement,
      abatementEfficiency,
      highUncertainty,
    },
  };
}
