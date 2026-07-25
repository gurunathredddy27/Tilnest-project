import type { NGFSScenarioId } from "../types";
import type { TransitionVaRResult } from "./transition-risk-types";
import type { PhysicalRiskSummary } from "./physical-risk-types";
import type {
  ClimateVaRResult,
  ClimateVaROutput,
} from "./financial-metrics-types";
import { HORIZON_YEARS } from "./transition-risk-types";

const SCENARIO_WEIGHTS: Record<NGFSScenarioId, number> = {
  NGFS_NET_ZERO_2050: 0.35,
  NGFS_DELAYED_TRANSITION: 0.30,
  NGFS_CURRENT_POLICIES: 0.20,
  NGFS_NDCS: 0.10,
  NGFS_BELOW_2C: 0.05,
};

function mapHorizonYear(year: number): "SHORT" | "MEDIUM" | "LONG" {
  if (year <= 2030) return "SHORT";
  if (year <= 2040) return "MEDIUM";
  return "LONG";
}

export function calculateClimateVaR(
  company: string,
  financialYear: string,
  transitionVaR: TransitionVaRResult[],
  physicalRisk: PhysicalRiskSummary[],
  scenarioIds: NGFSScenarioId[]
): ClimateVaROutput {
  const results: ClimateVaRResult[] = [];
  const horizonYears = Object.values(HORIZON_YEARS);

  for (const scenarioId of scenarioIds) {
    for (const horizonYear of horizonYears) {
      const horizon = mapHorizonYear(horizonYear);
      const tr = transitionVaR.find(
        (t) => t.scenarioId === scenarioId && t.horizonYear === horizonYear
      );
      const pr = physicalRisk.find(
        (p) => p.scenarioId === scenarioId && p.horizonYear === horizonYear
      );

      if (!tr) continue;

      const carbonLiability = tr.carbonLiability;
      const strandedAssetLoss = tr.strandedAssetValue;
      const revenueAtRisk = tr.revenueAtRisk;
      const physicalEAL = pr?.totalExpectedAnnualLossUSD ?? 0;
      const totalClimateVaR = carbonLiability + strandedAssetLoss + revenueAtRisk + physicalEAL;

      results.push({
        scenarioId,
        horizon,
        horizonYear,
        carbonLiability,
        strandedAssetLoss,
        revenueAtRisk,
        physicalEAL,
        totalClimateVaR,
      });
    }
  }

  // Scenario-weighted CVaR per horizon
  const weightedByHorizon: Record<string, number> = {};
  for (const horizon of ["SHORT", "MEDIUM", "LONG"] as const) {
    let weighted = 0;
    for (const r of results) {
      if (r.horizon === horizon) {
        const weight = SCENARIO_WEIGHTS[r.scenarioId] ?? 0.1;
        weighted += r.totalClimateVaR * weight;
      }
    }
    weightedByHorizon[horizon] = Math.round(weighted);
  }

  // Find worst scenario (highest total CVaR across all horizons)
  const scenarioTotals: Record<string, number> = {};
  for (const r of results) {
    scenarioTotals[r.scenarioId] = (scenarioTotals[r.scenarioId] ?? 0) + r.totalClimateVaR;
  }
  const worstScenario = Object.entries(scenarioTotals).reduce(
    (worst, [id, total]) => (!worst || total > worst[1] ? [id, total] : worst),
    ["", 0] as [string, number]
  )[0] as NGFSScenarioId;

  return {
    company,
    financialYear,
    results,
    weightedByHorizon,
    worstScenario,
  };
}
