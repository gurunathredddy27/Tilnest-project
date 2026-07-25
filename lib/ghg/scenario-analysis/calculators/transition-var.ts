import { calculateCarbonPrice } from "./carbon-price";
import { calculateEnergyTransition } from "./energy-transition";
import { calculateStrandedAssets } from "./stranded-assets";
import { calculateRevenueAtRisk } from "./revenue-at-risk";
import { HORIZON_YEARS } from "./transition-risk-types";
import type {
  TRCalculationInput,
  TransitionRiskOutput,
  TransitionVaRResult,
} from "./transition-risk-types";

export async function calculateTransitionRisk(
  input: TRCalculationInput
): Promise<TransitionRiskOutput> {
  const [carbonPriceResults, energyTransitionResults, strandedAssetResults, revenueAtRiskResults] =
    await Promise.all([
      calculateCarbonPrice(input),
      calculateEnergyTransition(input),
      calculateStrandedAssets(input),
      calculateRevenueAtRisk(input),
    ]);

  const transitionVaR: TransitionVaRResult[] = Object.entries(HORIZON_YEARS).map(
    ([horizon, horizonYear]) => {
      const carbonMatch = carbonPriceResults.find(
        (c) => c.year === horizonYear
      );
      const carbonLiability = carbonMatch?.totalLiability ?? 0;

      const strandedValue = strandedAssetResults.reduce(
        (sum, s) => sum + s.strandedValue,
        0
      );

      const revenueMatch = revenueAtRiskResults.find(
        (r) => r.year === horizonYear
      );
      const revenueAtRisk = revenueMatch?.revenueAtRisk ?? 0;

      const totalVaR = Math.round(carbonLiability + strandedValue + revenueAtRisk);

      return {
        scenarioId: input.scenarioId,
        horizon: horizon as "SHORT" | "MEDIUM" | "LONG",
        horizonYear,
        carbonLiability: Math.round(carbonLiability),
        strandedAssetValue: strandedValue,
        revenueAtRisk,
        totalVaR,
      };
    }
  );

  return {
    carbonPriceResults,
    energyTransitionResults,
    strandedAssetResults,
    revenueAtRiskResults,
    transitionVaR,
    scenarioId: input.scenarioId,
    company: input.company,
    financialYear: input.financialYear,
  };
}