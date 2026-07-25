import type { Tier2Input, CommuteMode } from "../types";
import { STANDARD_WORKING_DAYS, WTW_EF } from "../constants";
import { prorationMultiplier } from "../utils/proration";
import { calcRegionalWFH } from "../utils/wfh-splitter";
import { getRegionData } from "../data/census";
import { efService } from "@/lib/ghg/ef-service";

export type Tier2Result = {
  totalCommuteEmissions: number;
  totalWFHEmissions: number;
  totalEmissions: number;
  region: string;
  modalSplit: Record<string, number>;
  regionalAvgDistanceKm: number;
  metadata: any;
};

async function getWTWEF(mode: string, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["COMMUTE_WTW_EF"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "VEHICLE_DISTANCE", subcategory: mode, region: "GLOBAL", gas: "CO2e" });
  return factor?.value ?? (WTW_EF[mode as keyof typeof WTW_EF] || 0);
}

export async function calculateTier2(input: Tier2Input, monthsActive: number, efOverrides?: Record<string, number>): Promise<Tier2Result> {
  const pr = prorationMultiplier(monthsActive);
  const census = getRegionData(input.facilityRegion);
  const headcount = input.totalCompanyHeadcount || 1;
  const wfhPct = Math.min(Math.max(input.assumedWFHPercentage || 0, 0), 100) / 100;
  const officePct = 1 - wfhPct;

  const commutingHeadcount = input.isFullyRemote ? 0 : headcount * officePct;
  const wfhHeadcount = input.isFullyRemote ? headcount : headcount * wfhPct;

  let totalCommute = 0;
  for (const [mode, share] of Object.entries(census.modalSplit)) {
    if (share <= 0) continue;
    const modeHeadcount = commutingHeadcount * share;
    const rawEF = await getWTWEF(mode, efOverrides);
    const dailyRoundTrip = census.avgCommuteDistanceKm * 2;
    const perPerson = dailyRoundTrip * STANDARD_WORKING_DAYS * rawEF;
    totalCommute += perPerson * modeHeadcount;
  }

  const avgWFHPerPerson = calcRegionalWFH(census, wfhHeadcount > 0, efOverrides);
  const totalWFH = wfhHeadcount * avgWFHPerPerson;

  const totalEmissions = (totalCommute + totalWFH) * pr;

  return {
    totalCommuteEmissions: totalCommute * pr,
    totalWFHEmissions: totalWFH * pr,
    totalEmissions,
    region: input.facilityRegion,
    modalSplit: Object.fromEntries(
      Object.entries(census.modalSplit).map(([k, v]) => [k, v]),
    ) as Record<string, number>,
    regionalAvgDistanceKm: census.avgCommuteDistanceKm,
    metadata: {
      facilityRegion: input.facilityRegion,
      totalCompanyHeadcount: headcount,
      isFullyRemote: input.isFullyRemote,
      assumedWFHPercentage: input.assumedWFHPercentage,
      commutingHeadcount,
      wfhHeadcount,
      regionalCensus: census,
      prorationMultiplier: pr,
    },
  };
}
