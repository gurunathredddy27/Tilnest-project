import type { Tier3Input } from "../types";
import { prorationMultiplier } from "../utils/proration";
import { getNationalAverages } from "../data/national-averages";

export type Tier3Result = {
  totalCommuteEmissions: number;
  totalWFHEmissions: number;
  totalEmissions: number;
  nationalAverageEF: number;
  highUncertainty: boolean;
  metadata: any;
};

export function calculateTier3(input: Tier3Input, monthsActive: number): Tier3Result {
  const pr = prorationMultiplier(monthsActive);
  const averages = getNationalAverages(input.countryId || "");
  const headcount = input.totalCompanyHeadcount || 1;

  const totalEmissions = headcount * (averages.commutingEFPerFTE + averages.wfhEFPerFTE) * pr;

  return {
    totalCommuteEmissions: headcount * averages.commutingEFPerFTE * pr,
    totalWFHEmissions: headcount * averages.wfhEFPerFTE * pr,
    totalEmissions,
    nationalAverageEF: averages.commutingEFPerFTE + averages.wfhEFPerFTE,
    highUncertainty: true,
    metadata: {
      countryId: input.countryId || "",
      totalCompanyHeadcount: headcount,
      isFullyRemote: input.isFullyRemote,
      commutingEFPerFTE: averages.commutingEFPerFTE,
      wfhEFPerFTE: averages.wfhEFPerFTE,
      nationalAverageEF: averages.commutingEFPerFTE + averages.wfhEFPerFTE,
      prorationMultiplier: pr,
      highUncertainty: true,
    },
  };
}
