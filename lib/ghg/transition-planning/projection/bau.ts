import type { BAUPoint } from "../types";

export function computeBAUProjection(
  baselineYear: number,
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number,
  annualGrowthRate: number,
  targetYears: number[]
): BAUPoint[] {
  const maxYear = Math.max(...targetYears, baselineYear + 1);
  const points: BAUPoint[] = [];

  for (let year = baselineYear + 1; year <= maxYear; year++) {
    const exponent = year - baselineYear;
    const factor = Math.pow(1 + annualGrowthRate, exponent);
    const scope1 = baselineScope1 * factor;
    const scope2 = baselineScope2 * factor;
    const scope3 = baselineScope3 * factor;
    points.push({
      year,
      scope1,
      scope2,
      scope3,
      total: scope1 + scope2 + scope3,
    });
  }

  return points;
}
