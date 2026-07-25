import type { SolutionCalculationInput, SolutionBreakdown, SolutionCalculationResult } from "./types";
import { DEFAULT_MONTHS_ACTIVE } from "./constants";

export function calculateAdoptionImpact(
  input: SolutionCalculationInput,
  effectivenessTCO2ePerUnit: number | null,
  adoptionUnit: string,
  sector: string,
  cluster: string,
  classification: any,
  costUsdPerTCO2e: number | null,
  effectivenessUnit = "tCO₂e/yr"
): SolutionBreakdown {
  const monthsActive = input.monthsActive || DEFAULT_MONTHS_ACTIVE;
  const annual = effectivenessTCO2ePerUnit != null
    ? input.adoptionUnits * effectivenessTCO2ePerUnit
    : 0;
  const total = annual * (monthsActive / 12);

  return {
    solutionName: input.solutionName,
    source: input.source,
    sector,
    cluster,
    adoptionUnit,
    adoptionUnits: input.adoptionUnits,
    effectivenessTCO2ePerUnit,
    effectivenessUnit,
    annualReductionTCO2e: annual,
    totalReductionTCO2e: total,
    costUsdPerTCO2e,
    classification,
  };
}

export function aggregateResults(breakdowns: SolutionBreakdown[], monthsActive: number): SolutionCalculationResult {
  const totalAnnual = breakdowns.reduce((s, b) => s + b.annualReductionTCO2e, 0);
  const totalReduction = breakdowns.reduce((s, b) => s + b.totalReductionTCO2e, 0);
  const highUncertainty = breakdowns.some((b) => b.effectivenessTCO2ePerUnit == null);

  return {
    solutions: breakdowns,
    totalAnnualReductionTCO2e: totalAnnual,
    totalReductionTCO2e: totalReduction,
    monthsActive,
    highUncertainty,
  };
}
