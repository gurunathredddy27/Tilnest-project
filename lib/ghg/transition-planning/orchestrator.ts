import type {
  TransitionAction,
  ProjectionDataset,
  ProjectionResult,
  BAUPoint,
  SBTiPoint,
} from "./types";
import type { ExternalTrendConfig, ExternalTrendType } from "./external-trends/types";
import type { MACDataset } from "./mac/types";
import type { SSPDataset } from "./ssp/types";
import { computeBAUProjection } from "./projection/bau";
import { computeSBTiPathway } from "./projection/sbti-pathway";
import { computeActionROI } from "./actions/roi";
import { computeActionImpact } from "./actions/impact";
import { computeExternalTrendReductions } from "./external-trends/calculator";
import { computeMACDataset } from "./mac/calculator";
import { computeSSPProjections } from "./ssp/calculator";

export function computeProjection(params: {
  baselineYear: number;
  baselineScope1: number;
  baselineScope2: number;
  baselineScope3: number;
  annualGrowthRate: number;
  targetYears: number[];
  externalTrends: ExternalTrendConfig[];
  actions: TransitionAction[];
  historical: { year: number; scope1: number; scope2: number; scope3: number }[];
}): ProjectionResult {
  const {
    baselineYear,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    annualGrowthRate,
    targetYears,
    externalTrends,
    actions,
    historical,
  } = params;

  const bau = computeBAUProjection(
    baselineYear,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    annualGrowthRate,
    targetYears
  );

  const baselineTotal = baselineScope1 + baselineScope2 + baselineScope3;
  const sbtiPathway = computeSBTiPathway(baselineTotal, baselineYear, targetYears);

  const activeActions = actions.filter((a) => a.isActive);

  let totalAbatement = 0;
  let totalSavings = 0;
  let paybackSum = 0;
  let paybackCount = 0;

  const actionReductions: { year: number; reduction: number }[] = [];

  for (const action of activeActions) {
    const { netSavings, paybackPeriod } = computeActionROI(action);
    const { netGhgAbatement } = computeActionImpact(
      action,
      baselineScope1,
      baselineScope2,
      baselineScope3
    );

    action.netSavings = netSavings;
    action.paybackPeriod = paybackPeriod;
    action.netGhgAbatement = netGhgAbatement;

    const usefulLife = Math.max(action.targetYear - baselineYear, 1);
    const annualizedCapEx = action.capitalInvestment / usefulLife;
    action.marginalAbatementCost =
      netGhgAbatement > 0 ? (annualizedCapEx - netSavings) / netGhgAbatement : 0;

    totalAbatement += netGhgAbatement;
    totalSavings += netSavings;
    if (isFinite(paybackPeriod)) {
      paybackSum += paybackPeriod;
      paybackCount++;
    }

    for (const year of targetYears) {
      const yearsFromNow = year - baselineYear;
      const actionYearReduction = netGhgAbatement * Math.min(yearsFromNow / (targetYears[0] - baselineYear), 1);
      actionReductions.push({ year, reduction: actionYearReduction });
    }
  }

  const reductionsByYear: Record<number, number> = {};
  for (const r of actionReductions) {
    reductionsByYear[r.year] = (reductionsByYear[r.year] || 0) + r.reduction;
  }

  // Compute per-trend external reductions
  const trendResults = computeExternalTrendReductions({
    baselineYear,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    targetYears,
    trends: externalTrends,
  });

  const externalByYear: Record<number, number> = {};
  const externalByTypeByYear: Record<number, Record<ExternalTrendType, number>> = {};
  for (const tr of trendResults) {
    externalByYear[tr.year] = tr.totalReduction;
    externalByTypeByYear[tr.year] = tr.byType;
  }

  // Fallback: if no trends configured, compute flat legacy percentage
  if (externalTrends.length === 0) {
    for (const b of bau) {
      externalByYear[b.year] = 0;
    }
  }

  const withActions = bau.map((b) => {
    const extReduction = externalByYear[b.year] || 0;
    const actReduction = reductionsByYear[b.year] || 0;
    return {
      year: b.year,
      total: Math.max(0, b.total - extReduction - actReduction),
    };
  });

  const externalTrendsData = bau.map((b) => ({
    year: b.year,
    reduction: externalByYear[b.year] || 0,
  }));

  const externalTrendsByType = bau.map((b) => ({
    year: b.year,
    byType: externalByTypeByYear[b.year] || ({} as Record<ExternalTrendType, number>),
  }));

  const allYears = [
    ...historical.map((h) => h.year),
    ...bau.map((b) => b.year),
  ];
  const uniqueYears = [...new Set(allYears)].sort((a, b) => a - b);

  const projection: ProjectionDataset = {
    years: uniqueYears,
    historical,
    bau,
    sbtiPathway,
    withActions,
    externalTrends: externalTrendsData,
    externalTrendsByType,
  };

  const macCurve = computeMACDataset(
    activeActions,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    baselineYear
  );

  const warmingScenarios: SSPDataset = computeSSPProjections({
    baselineYear,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    targetYears,
    actions: activeActions,
    externalTrends,
  });

  return {
    projection,
    macCurve,
    warmingScenarios,
    totalAbatement,
    totalSavings,
    averagePayback: paybackCount > 0 ? paybackSum / paybackCount : 0,
  };
}
