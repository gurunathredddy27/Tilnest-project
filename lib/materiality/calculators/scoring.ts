import type { ScoringEntry, SurveyRatingScale, IROType } from "../types";
import { getMaterialityCategory } from "../constants";

export function calcSeverity(entry: Partial<ScoringEntry>): number {
  const scale = entry.finalScale ?? 3;
  const scope = entry.finalScope ?? 3;
  const irremediability = entry.finalIrremediability ?? 3;
  // Irremediability is ignored if Type = Positive Impact
  if (entry.iroType === "IMPACT_POSITIVE") {
    return Math.max(scale, scope);
  }
  return Math.max(scale, scope, irremediability);
}

export function calcImpactScore(entry: Partial<ScoringEntry>): number {
  const severity = calcSeverity(entry);
  const likelihood = entry.likelihood ?? 3;
  return severity * likelihood;
}

export function calcFinancialScore(entry: Partial<ScoringEntry>): number {
  const mag = entry.financialMagnitude ?? 3;
  const like = entry.financialLikelihood ?? 3;
  return mag * like;
}

export function computeScoringEntry(entry: Partial<ScoringEntry>): Partial<ScoringEntry> {
  let likelihood = entry.likelihood;
  // If IRO Status is "ACTUAL", treat likelihood as 5
  if (entry.iroStatus === "ACTUAL") {
    likelihood = 5;
  }

  const severity = calcSeverity(entry);
  const impactScore = severity * (likelihood ?? 3);
  const financialScore = calcFinancialScore(entry);
  const maxScore = Math.max(impactScore, financialScore);
  const materialityCategory = getMaterialityCategory(maxScore).category;

  return {
    ...entry,
    likelihood,
    severity,
    finalImpactScore: impactScore,
    finalFinancialScore: financialScore,
    materialityCategory,
  };
}

export function requiresDeviationJustification(entry: Partial<ScoringEntry>): boolean {
  const bScale = entry.baselineScale;
  const bScope = entry.baselineScope;
  const bIrremed = entry.baselineIrremediability;
  if (bScale === undefined || bScope === undefined || bIrremed === undefined) return false;
  const fScale = entry.finalScale ?? 3;
  const fScope = entry.finalScope ?? 3;
  const fIrremed = entry.finalIrremediability ?? 3;
  return fScale !== bScale || fScope !== bScope || fIrremed !== bIrremed;
}

export function requiresDivergenceJustification(entry: Partial<ScoringEntry>): boolean {
  const baseline = entry.baselineFinancialScore ?? 0;
  const financialScore = calcFinancialScore(entry);
  return baseline >= 4.0 && financialScore <= 8;
}

export function isRowLocked(
  entry: Partial<ScoringEntry>,
  userRole: string | null,
  rbacMode: boolean
): boolean {
  if (!rbacMode) return false;
  if (!entry.assignedRole) return true;
  if (!userRole) return true;
  return entry.assignedRole !== userRole;
}
