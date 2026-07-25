import type { SolutionCalculationInput, SolutionCalculationResult } from "./types";
import { getSolutionByName } from "./service";
import { calculateAdoptionImpact, aggregateResults } from "./calculators";
import { DEFAULT_MONTHS_ACTIVE } from "./constants";

export async function calculateSolution(input: SolutionCalculationInput): Promise<SolutionCalculationResult> {
  const sol = await getSolutionByName(input.source, input.solutionName, input.region);

  const monthsActive = input.monthsActive || DEFAULT_MONTHS_ACTIVE;

  const breakdown = calculateAdoptionImpact(
    input,
    sol?.effectivenessTCO2ePerUnit ?? null,
    sol?.adoptionUnit ?? "units",
    sol?.sector ?? "Unknown",
    sol?.cluster ?? "Unknown",
    sol?.classification ?? "COMING_SOON",
    sol?.costUsdPerTCO2e ?? null,
    sol?.effectivenessUnit ?? "tCO₂e/yr"
  );

  return aggregateResults([breakdown], monthsActive);
}
