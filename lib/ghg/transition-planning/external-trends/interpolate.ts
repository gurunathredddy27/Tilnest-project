import type { ExternalTrendCurvePoint } from "./types";

export function interpolateCurve(
  curve: ExternalTrendCurvePoint[],
  targetYear: number
): number {
  if (curve.length === 0) return 0;
  if (targetYear <= curve[0].year) return curve[0].factor;
  if (targetYear >= curve[curve.length - 1].year)
    return curve[curve.length - 1].factor;

  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i];
    const b = curve[i + 1];
    if (targetYear >= a.year && targetYear <= b.year) {
      const t = (targetYear - a.year) / (b.year - a.year);
      return a.factor + t * (b.factor - a.factor);
    }
  }
  return 0;
}
