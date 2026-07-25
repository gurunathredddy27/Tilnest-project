import type { AgriculturalInput, AgriculturalResult, RoutingDestination } from "./types";
import { calculateTier1 } from "./calculators/tier1";
import { calculateTier2Livestock } from "./calculators/tier2-livestock";
import { calculateTier2Crop } from "./calculators/tier2-crop";
import { calculateTier3 } from "./calculators/tier3";
import { calculateTier4 } from "./calculators/tier4";

export async function calculateAgriculturalEmissions(input: AgriculturalInput): Promise<AgriculturalResult> {
  const dest: RoutingDestination = "SCOPE_1";
  const pr = Math.max(0, Math.min(12, input.monthsActive ?? 12)) / 12;
  let scope1CO2e = 0;
  let highUncertainty = false;
  let tierBreakdown: any = {};

  const efOverrides = input.efOverrides;

  if (input.tier === "TIER_1" && input.tier1) {
    const result = await calculateTier1(input.tier1);
    scope1CO2e = result.scope1CO2e * pr;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      measuredCO2e: input.tier1.measuredCO2e,
      activityDate: input.tier1.activityDate,
    };
  }

  if (input.tier === "TIER_2_LIVESTOCK" && input.tier2Livestock) {
    const result = await calculateTier2Livestock(input.tier2Livestock, efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      entericCO2e: result.entericCO2e * pr,
      manureCO2e: result.manureCO2e * pr,
      entericCh4Kg: result.entericCh4Kg,
      manureCh4Kg: result.manureCh4Kg,
      gwpUsed: result.gwpUsed,
    };
  }

  if (input.tier === "TIER_2_CROP" && input.tier2Crop) {
    const result = await calculateTier2Crop(input.tier2Crop, efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      pathway: result.pathway,
      gasType: result.gasType,
      gwpUsed: result.gwpUsed,
    };
  }

  if (input.tier === "TIER_3" && input.tier3) {
    const result = await calculateTier3(input.tier3, efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      landFactor: result.landFactor,
      hectares: input.tier3.hectares,
    };
  }

  if (input.tier === "TIER_4" && input.tier4) {
    const result = await calculateTier4(input.tier4, efOverrides);
    scope1CO2e = result.scope1CO2e * pr;
    highUncertainty = result.highUncertainty;
    tierBreakdown = {
      scope1CO2e: result.scope1CO2e * pr,
      estimatedHeadCount: result.estimatedHeadCount,
      estimatedMassKg: result.estimatedMassKg,
      highUncertainty: result.highUncertainty,
    };
  }

  return {
    routingDestination: dest,
    tier: input.tier,
    scope1CO2e,
    monthsActive: input.monthsActive ?? 12,
    prorationMultiplier: pr,
    highUncertainty,
    tierBreakdown,
    metadata: {
      tier: input.tier,
      monthsActive: input.monthsActive ?? 12,
      prorationMultiplier: pr,
      highUncertainty,
    },
  };
}
