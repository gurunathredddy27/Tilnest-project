export type {
  NormalizedEntry,
  Summary,
  TopSource,
  MonthlyEmissions,
  CategoryTableRow,
  TrendDataRow,
} from "./types";

export {
  UPSTREAM_CATEGORIES,
  DOWNSTREAM_CATEGORIES,
  FINANCIAL_MONTHS,
} from "./types";

export { collectAllEntries, computeSummary } from "./engine";
