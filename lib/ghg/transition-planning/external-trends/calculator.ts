import type {
  ExternalTrendType,
  ExternalTrendConfig,
  ExternalTrendResult,
} from "./types";
import { TREND_CURVES, TREND_SCOPE_MAPPING } from "./constants";
import { interpolateCurve } from "./interpolate";

function computeTrendReduction(
  trendType: ExternalTrendType,
  year: number,
  intensity: number,
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number
): number {
  const curve = TREND_CURVES[trendType];
  const rawFactor = interpolateCurve(curve, year);
  const scaledFactor = rawFactor * (intensity / 100);

  const mapping = TREND_SCOPE_MAPPING.find((m) => m.type === trendType);
  if (!mapping) return 0;

  let baselineTotal = 0;
  for (const scope of mapping.affectedScopes) {
    if (scope === "scope1") baselineTotal += baselineScope1;
    else if (scope === "scope2") baselineTotal += baselineScope2;
    else if (scope === "scope3") baselineTotal += baselineScope3;
  }

  return baselineTotal * scaledFactor;
}

export function computeExternalTrendReductions(params: {
  baselineYear: number;
  baselineScope1: number;
  baselineScope2: number;
  baselineScope3: number;
  targetYears: number[];
  trends: ExternalTrendConfig[];
}): ExternalTrendResult[] {
  const {
    baselineYear,
    baselineScope1,
    baselineScope2,
    baselineScope3,
    targetYears,
    trends,
  } = params;

  const maxYear = Math.max(...targetYears, baselineYear + 1);
  const results: ExternalTrendResult[] = [];

  for (let year = baselineYear + 1; year <= maxYear; year++) {
    const byType = {} as Record<ExternalTrendType, number>;
    let totalReduction = 0;

    for (const trend of trends) {
      if (!trend.enabled) {
        byType[trend.type] = 0;
        continue;
      }
      const reduction = computeTrendReduction(
        trend.type,
        year,
        trend.intensity,
        baselineScope1,
        baselineScope2,
        baselineScope3
      );
      byType[trend.type] = reduction;
      totalReduction += reduction;
    }

    results.push({ year, byType, totalReduction });
  }

  return results;
}
