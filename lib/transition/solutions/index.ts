export { calculateSolution } from "./orchestrator";
export { querySolutions, getSolutionByName } from "./service";
export { calculateAdoptionImpact, aggregateResults } from "./calculators";
export type {
  SolutionCalculationInput,
  SolutionCalculationResult,
  SolutionBreakdown,
  SolutionRecord,
  SolutionSource,
  SolutionClassification,
} from "./types";
export { SOLUTION_SECTORS, SOLUTION_CLUSTERS, DEFAULT_MONTHS_ACTIVE } from "./constants";
