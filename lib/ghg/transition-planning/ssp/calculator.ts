import type {
  SSPScenarioResult,
  SSPDataset,
  SSPYearPoint,
  SSPScenarioSummary,
} from "./types";
import type { TransitionAction } from "../types";
import type { ExternalTrendConfig } from "../external-trends/types";
import { SSP_SCENARIOS } from "./constants";
import { TREND_CURVES, TREND_SCOPE_MAPPING } from "../external-trends/constants";
import { interpolateCurve } from "../external-trends/interpolate";

const ACTION_SCOPE_MAP: Record<string, "scope1" | "scope2" | "scope3"> = {
  ENERGY: "scope2",
  TRAVEL: "scope3",
  WASTE: "scope3",
  PROCESS: "scope1",
  TRANSPORT: "scope3",
  OTHER: "scope1",
};

function projectScopeYear(
  baselineScope: number,
  annualReductionPct: number,
  yearsFromBaseline: number
): number {
  if (baselineScope <= 0) return 0;
  const factor = Math.pow(1 - annualReductionPct, yearsFromBaseline);
  return baselineScope * Math.max(0, factor);
}

function computeActionReductionsByScope(
  actions: TransitionAction[],
  baselineYear: number,
  targetYears: number[]
): { year: number; scope1: number; scope2: number; scope3: number; total: number }[] {
  const maxYear = Math.max(...targetYears, baselineYear + 1);
  const activeActions = actions.filter((a) => a.isActive && (a.netGhgAbatement || 0) > 0);

  const result: { year: number; scope1: number; scope2: number; scope3: number; total: number }[] = [];
  for (let year = baselineYear; year <= maxYear; year++) {
    let s1 = 0, s2 = 0, s3 = 0;
    for (const action of activeActions) {
      const abatement = action.netGhgAbatement || 0;
      const scope = ACTION_SCOPE_MAP[action.type] || "scope1";
      const yearsFromBaseline = year - baselineYear;
      const ramp = Math.min(yearsFromBaseline / Math.max((action.targetYear || 2030) - baselineYear, 1), 1);
      const annualReduction = abatement * ramp;
      if (scope === "scope1") s1 += annualReduction;
      else if (scope === "scope2") s2 += annualReduction;
      else s3 += annualReduction;
    }
    result.push({ year, scope1: s1, scope2: s2, scope3: s3, total: s1 + s2 + s3 });
  }
  return result;
}

function computeTrendReductionsForTrajectory(
  trends: ExternalTrendConfig[],
  trajectory: SSPYearPoint[]
): { year: number; scope1: number; scope2: number; scope3: number; total: number }[] {
  return trajectory.map((point) => {
    let s1 = 0, s2 = 0, s3 = 0;
    for (const trend of trends) {
      if (!trend.enabled) continue;
      const curve = TREND_CURVES[trend.type];
      if (!curve) continue;
      const rawFactor = interpolateCurve(curve, point.year);
      const scaledFactor = rawFactor * (trend.intensity / 100);
      const mapping = TREND_SCOPE_MAPPING.find((m) => m.type === trend.type);
      if (!mapping) continue;
      for (const scope of mapping.affectedScopes) {
        let scopeVal = 0;
        if (scope === "scope1") scopeVal = point.scope1;
        else if (scope === "scope2") scopeVal = point.scope2;
        else if (scope === "scope3") scopeVal = point.scope3;
        const reduction = scopeVal * scaledFactor;
        if (scope === "scope1") s1 += reduction;
        else if (scope === "scope2") s2 += reduction;
        else s3 += reduction;
      }
    }
    return { year: point.year, scope1: s1, scope2: s2, scope3: s3, total: s1 + s2 + s3 };
  });
}

function buildTrajectory(
  baselineYear: number,
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number,
  annualReductionPct: number,
  targetYears: number[]
): SSPYearPoint[] {
  const maxYear = Math.max(...targetYears, baselineYear + 1);
  const points: SSPYearPoint[] = [];

  points.push({
    year: baselineYear,
    scope1: baselineScope1,
    scope2: baselineScope2,
    scope3: baselineScope3,
    total: baselineScope1 + baselineScope2 + baselineScope3,
  });

  for (let year = baselineYear + 1; year <= maxYear; year++) {
    const yearsFromBaseline = year - baselineYear;
    const scope1 = projectScopeYear(baselineScope1, annualReductionPct, yearsFromBaseline);
    const scope2 = projectScopeYear(baselineScope2, annualReductionPct, yearsFromBaseline);
    const scope3 = projectScopeYear(baselineScope3, annualReductionPct, yearsFromBaseline);
    points.push({ year, scope1, scope2, scope3, total: scope1 + scope2 + scope3 });
  }

  return points;
}

export function computeSSPProjections(params: {
  baselineYear: number;
  baselineScope1: number;
  baselineScope2: number;
  baselineScope3: number;
  targetYears: number[];
  actions: TransitionAction[];
  externalTrends: ExternalTrendConfig[];
}): SSPDataset {
  const { baselineYear, baselineScope1, baselineScope2, baselineScope3, targetYears, actions, externalTrends } = params;

  const baselineTotal = baselineScope1 + baselineScope2 + baselineScope3;
  const maxYear = Math.max(...targetYears, baselineYear + 1);

  const actionReductions = computeActionReductionsByScope(actions, baselineYear, targetYears);

  const scenarios: SSPScenarioResult[] = SSP_SCENARIOS.map((def) => {
    const rawTrajectory = buildTrajectory(
      baselineYear, baselineScope1, baselineScope2, baselineScope3,
      def.annualReductionPct, targetYears
    );

    const trendReductions = computeTrendReductionsForTrajectory(externalTrends, rawTrajectory);

    const trajectory = rawTrajectory.map((point, i) => {
      const action = actionReductions[i] || { scope1: 0, scope2: 0, scope3: 0, total: 0 };
      const trend = trendReductions[i] || { scope1: 0, scope2: 0, scope3: 0, total: 0 };
      const scope1 = Math.max(0, point.scope1 - action.scope1 - trend.scope1);
      const scope2 = Math.max(0, point.scope2 - action.scope2 - trend.scope2);
      const scope3 = Math.max(0, point.scope3 - action.scope3 - trend.scope3);
      return { year: point.year, scope1, scope2, scope3, total: scope1 + scope2 + scope3 };
    });

    const lastRaw = rawTrajectory[rawTrajectory.length - 1];
    const lastPoint = trajectory[trajectory.length - 1];
    const cumulativeReductionPct = baselineTotal > 0
      ? ((baselineTotal - lastRaw.total) / baselineTotal) * 100
      : 0;

    const lastAction = actionReductions[actionReductions.length - 1];
    const lastTrend = trendReductions[trendReductions.length - 1];
    const externalTrendContribution = lastTrend ? lastTrend.total : 0;
    const actionContribution = lastAction ? lastAction.total : 0;
    const finalProjectedEmissions = lastPoint ? lastPoint.total : baselineTotal;
    const totalChangePct = baselineTotal > 0
      ? ((baselineTotal - finalProjectedEmissions) / baselineTotal) * 100
      : 0;

    const summary: SSPScenarioSummary = {
      finalProjectedEmissions,
      totalChangePct,
      externalTrendContribution,
      actionContribution,
      totalImpact: externalTrendContribution + actionContribution,
      externalTrendPct: baselineTotal > 0 ? (externalTrendContribution / baselineTotal) * 100 : 0,
      actionPct: baselineTotal > 0 ? (actionContribution / baselineTotal) * 100 : 0,
      totalImpactPct: baselineTotal > 0 ? ((externalTrendContribution + actionContribution) / baselineTotal) * 100 : 0,
    };

    return {
      scenarioId: def.id,
      label: def.label,
      warmingClass: def.warmingClass,
      color: def.color,
      description: def.description,
      businessImplication: def.businessImplication,
      trajectory,
      cumulativeReductionPct,
      summary,
    };
  });

  const sbtiTrajectory: { year: number; requiredTotal: number }[] = [];
  for (let year = baselineYear; year <= maxYear; year++) {
    const yearsFromBaseline = year - baselineYear;
    const totalHorizon = Math.max(...targetYears) - baselineYear;
    const reductionPct = Math.min(yearsFromBaseline / totalHorizon, 1) * 1.0;
    sbtiTrajectory.push({ year, requiredTotal: baselineTotal * (1 - reductionPct) });
  }

  return {
    baseline: { year: baselineYear, total: baselineTotal, scope1: baselineScope1, scope2: baselineScope2, scope3: baselineScope3 },
    scenarios,
    sbtiPathway: sbtiTrajectory,
  };
}
