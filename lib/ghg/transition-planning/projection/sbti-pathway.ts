import type { SBTiPoint } from "../types";
import { SBTI_1_5C_TARGETS } from "../constants";

export function computeSBTiPathway(
  baselineTotal: number,
  baselineYear: number,
  targetYears: number[]
): SBTiPoint[] {
  const maxYear = Math.max(...targetYears, baselineYear + 1);
  const sortedTargets = Object.entries(SBTI_1_5C_TARGETS)
    .map(([y, r]) => ({ year: Number(y), reduction: r }))
    .sort((a, b) => a.year - b.year);

  const points: SBTiPoint[] = [];

  for (let year = baselineYear + 1; year <= maxYear; year++) {
    let reductionPct = 0;

    const beforeFirst = year <= sortedTargets[0].year;
    const afterLast = year >= sortedTargets[sortedTargets.length - 1].year;

    if (beforeFirst) {
      const first = sortedTargets[0];
      const prev = { year: baselineYear, reduction: 0 };
      const t = (year - prev.year) / (first.year - prev.year);
      reductionPct = prev.reduction + t * (first.reduction - prev.reduction);
    } else if (afterLast) {
      reductionPct = sortedTargets[sortedTargets.length - 1].reduction;
    } else {
      for (let i = 0; i < sortedTargets.length - 1; i++) {
        const a = sortedTargets[i];
        const b = sortedTargets[i + 1];
        if (year >= a.year && year <= b.year) {
          const t = (year - a.year) / (b.year - a.year);
          reductionPct = a.reduction + t * (b.reduction - a.reduction);
          break;
        }
      }
    }

    const requiredTotal = baselineTotal * (1 - reductionPct);
    points.push({ year, requiredTotal: Math.max(0, requiredTotal) });
  }

  return points;
}
