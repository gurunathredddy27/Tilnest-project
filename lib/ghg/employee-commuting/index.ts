export type {
  CommuteMode,
  WFHHeatingSource,
  CommutingTier,
  RoutingDestination,
  EmployeeSurveyEntry,
  Tier1Input,
  Tier2Input,
  Tier3Input,
  CommutingInput,
  EmployeeResult,
  CommutingResult,
} from "./types";

export type { Tier1Result } from "./calculators/tier1";
export type { Tier2Result } from "./calculators/tier2";
export type { Tier3Result } from "./calculators/tier3";

export { calculateTier1 } from "./calculators/tier1";
export { calculateTier2 } from "./calculators/tier2";
export { calculateTier3 } from "./calculators/tier3";
export { calculateCommuting } from "./orchestrator";

export { getPostcodeGridEF } from "./utils/grid-ef";
export { calcWFH, calcRegionalWFH } from "./utils/wfh-splitter";
export { STANDARD_WORKING_DAYS, WTW_EF } from "./constants";
export { getRegionData } from "./data/census";
export { getNationalAverages } from "./data/national-averages";
