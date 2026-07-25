export type {
  SSPScenarioId,
  SSPWarmingClass,
  SSPFactorCategory,
  SSPFactorMethod,
  SSPScenarioDef,
  SSPYearPoint,
  SSPScenarioResult,
  SSPScenarioSummary,
  SSPDataset,
} from "./types";

export { SSP_SCENARIOS, SSP_FACTOR_ROWS, SSP_COLORS } from "./constants";
export { computeSSPProjections } from "./calculator";
