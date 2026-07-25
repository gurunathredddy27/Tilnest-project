import type { CommutingInput, CommutingResult, EmployeeResult, RoutingDestination } from "./types";
import { prorationMultiplier } from "./utils/proration";
import { calculateTier1 } from "./calculators/tier1";
import { calculateTier2 } from "./calculators/tier2";
import { calculateTier3 } from "./calculators/tier3";

export async function calculateCommuting(input: CommutingInput): Promise<CommutingResult> {
  const dest: RoutingDestination = "SCOPE_3_CAT_7";
  const pr = prorationMultiplier(input.monthsActive);

  const metadata: any = {
    routingDestination: dest,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
  };

  let totalCommuteEmissions = 0;
  let totalWFHEmissions = 0;
  let scope3CO2e = 0;
  let totalCompanyHeadcount = 0;
  let isFullyRemote = false;
  let totalValidResponses = 0;
  let extrapolationFactor = 1;
  let responseRate = 0;
  let responseRateLow = false;
  let employeeResults: EmployeeResult[] | undefined;
  let region: string | undefined;
  let modalSplit: Record<string, number> | undefined;
  let regionalAvgDistanceKm: number | undefined;
  let nationalAverageEF: number | undefined;
  let highUncertainty: boolean | undefined;

  if (input.tier === "TIER_1" && input.tier1) {
    const result = await calculateTier1(input.tier1, input.monthsActive, input.efOverrides);
    totalCommuteEmissions = result.totalCommuteEmissions;
    totalWFHEmissions = result.totalWFHEmissions;
    scope3CO2e = result.totalEmissions;
    totalCompanyHeadcount = input.tier1.totalCompanyHeadcount;
    isFullyRemote = input.tier1.isFullyRemote;
    totalValidResponses = result.totalValidResponses;
    extrapolationFactor = result.extrapolationFactor;
    responseRate = result.responseRate;
    responseRateLow = result.responseRateLow;
    employeeResults = result.employeeResults;
    metadata.tier1 = result.metadata;
  }

  if (input.tier === "TIER_2" && input.tier2) {
    const result = await calculateTier2(input.tier2, input.monthsActive, input.efOverrides);
    totalCommuteEmissions = result.totalCommuteEmissions;
    totalWFHEmissions = result.totalWFHEmissions;
    scope3CO2e = result.totalEmissions;
    totalCompanyHeadcount = input.tier2.totalCompanyHeadcount;
    isFullyRemote = input.tier2.isFullyRemote;
    region = result.region;
    modalSplit = result.modalSplit;
    regionalAvgDistanceKm = result.regionalAvgDistanceKm;
    metadata.tier2 = result.metadata;
  }

  if (input.tier === "TIER_3" && input.tier3) {
    const result = calculateTier3(input.tier3, input.monthsActive);
    totalCommuteEmissions = result.totalCommuteEmissions;
    totalWFHEmissions = result.totalWFHEmissions;
    scope3CO2e = result.totalEmissions;
    totalCompanyHeadcount = input.tier3.totalCompanyHeadcount;
    isFullyRemote = input.tier3.isFullyRemote;
    nationalAverageEF = result.nationalAverageEF;
    highUncertainty = result.highUncertainty;
    metadata.tier3 = result.metadata;
  }

  return {
    routingDestination: dest,
    tier: input.tier,
    scope3CO2e,
    totalCommuteEmissions,
    totalWFHEmissions,
    totalCompanyHeadcount,
    isFullyRemote,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
    totalValidResponses,
    extrapolationFactor,
    responseRate,
    responseRateLow,
    employeeResults,
    region,
    modalSplit,
    regionalAvgDistanceKm,
    nationalAverageEF,
    highUncertainty,
    metadata,
  };
}
