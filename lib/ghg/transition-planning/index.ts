export type {
  ProjectionYear,
  ActionType,
  ActionStatus,
  TransitionAction,
  TransitionAssessment,
  BAUPoint,
  SBTiPoint,
  HistoricalPoint,
  ProjectionDataset,
  ProjectionResult,
} from "./types";

export {
  DEFAULT_ANNUAL_GROWTH_RATE,
  DEFAULT_UTILITY_RATE,
  PROJECTION_YEARS,
  SBTI_1_5C_TARGETS,
  ACTION_TYPE_LABELS,
  ACTION_TYPE_COLORS,
  STATUS_LABELS,
  STATUS_COLORS,
} from "./constants";

export { computeBAUProjection } from "./projection/bau";
export { computeSBTiPathway } from "./projection/sbti-pathway";
export { computeActionROI } from "./actions/roi";
export { computeActionImpact } from "./actions/impact";
export { computeProjection } from "./orchestrator";
export { fetchBaseline, fetchHistorical } from "./aggregation";

export {
  computeExternalTrendReductions,
  TREND_CURVES,
  TREND_SCOPE_MAPPING,
  TREND_LABELS,
  TREND_DESCRIPTIONS,
  TREND_COLORS,
} from "./external-trends";

export type {
  ExternalTrendType,
  ExternalTrendConfig,
  ExternalTrendCurvePoint,
  ExternalTrendResult,
  TrendScopeMapping,
} from "./external-trends";

export {
  MAC_THRESHOLDS,
  MAC_CATEGORY_LABELS,
  MAC_CATEGORY_COLORS,
} from "./mac";

export { computeMACPoint, computeMACDataset } from "./mac";

export type {
  MACPoint,
  MACDataset,
  MACCategory,
} from "./mac";

export {
  SSP_SCENARIOS,
  SSP_FACTOR_ROWS,
  SSP_COLORS,
} from "./ssp";

export { computeSSPProjections } from "./ssp";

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
} from "./ssp";
