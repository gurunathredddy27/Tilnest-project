import type { NGFSScenarioId } from "../types";
import type { TransitionVaRResult } from "./transition-risk-types";
import type { PhysicalRiskSummary } from "./physical-risk-types";

// ── Distribution Specifications ──

export type DistributionType = "NORMAL" | "LOG_NORMAL" | "BETA" | "UNIFORM";

export type DistributionSpec = {
  type: DistributionType;
  /** Normal: mean, LogNormal: ln(mean), Beta: mode (derived α/β if alpha/beta omitted) */
  mean: number;
  /** Normal: stddev, LogNormal: volatility, Beta: dispersion (derived α/β if alpha/beta omitted) */
  stddev: number;
  /** Beta only: alpha parameter */
  alpha?: number;
  /** Beta only: beta parameter */
  beta?: number;
  /** Lower bound clamp */
  min?: number;
  /** Upper bound clamp */
  max?: number;
};

// ── Risk Variable Names (correlation matrix axes) ──

export type RiskVariable =
  | "carbonLiability"
  | "strandedAssetValue"
  | "revenueAtRisk"
  | "physicalEAL"
  | "businessInterruption"
  | "interestRateShock";

export const RISK_VARIABLES: RiskVariable[] = [
  "carbonLiability",
  "strandedAssetValue",
  "revenueAtRisk",
  "physicalEAL",
  "businessInterruption",
  "interestRateShock",
];

export const RISK_VARIABLE_LABELS: Record<RiskVariable, string> = {
  carbonLiability: "Carbon Liability",
  strandedAssetValue: "Stranded Assets",
  revenueAtRisk: "Revenue at Risk",
  physicalEAL: "Physical EAL",
  businessInterruption: "Business Interruption",
  interestRateShock: "Interest Rate Shock",
};

// ── Correlation Matrix ──

export type CorrelationMatrix = number[][]; // 6×6 symmetric, diagonal = 1

// ── Monte Carlo Input ──

export type MCInput = {
  company: string;
  financialYear: string;
  scenarioId: NGFSScenarioId;
  /** Number of simulation runs */
  numRuns: number;
  /** Use Gaussian Copula for correlated sampling */
  useCopula: boolean;
  /** Optional seed for deterministic/reproducible simulations */
  seed?: number;
  /** Override default correlation matrix (optional) */
  correlationMatrix?: CorrelationMatrix;
  /** Override default distribution parameters (optional) */
  distributions?: Partial<Record<RiskVariable, DistributionSpec>>;
  /** Baseline financial parameters for per-run metric calculation */
  baselineEBITDA: number;
  totalDebt: number;
  annualDebtService: number;
  baselineRevenue: number;
  lgd: number;
  /** Deterministic Phase 2 outputs (used to derive distribution centers) */
  transitionVaR: TransitionVaRResult[];
  /** Deterministic Phase 3 outputs (used to derive distribution centers) */
  physicalRisk: PhysicalRiskSummary[];
  /** Horizons to simulate */
  horizons: ("SHORT" | "MEDIUM" | "LONG")[];
};

// ── Single Simulation Run Result ──

export type MCRunResult = {
  runIndex: number;
  /** Sampled risk variables */
  sampledCarbonLiability: number;
  sampledStrandedValue: number;
  sampledRevenueAtRisk: number;
  sampledPhysicalEAL: number;
  sampledBusinessInterruption: number;
  sampledInterestRateShock: number;
  /** Computed financial metrics for this run */
  ebitdaImpact: number;
  adjustedEBITDA: number;
  adjustedDSCR: number;
  probabilityOfDefault: number;
  expectedCreditLoss: number;
  totalClimateVaR: number;
};

// ── Percentile Summary ──

export type PercentileSummary = {
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  /** 99.5th percentile — true tail risk measure for ICAAP */
  p99P5: number;
  mean: number;
  stddev: number;
  min: number;
  max: number;
};

// ── MC Output Per Metric ──

export type MCMetricDistribution = {
  metricName: string;
  percentiles: PercentileSummary;
  /** Histogram bins for charting: [binStart, count][] */
  histogram: [number, number][];
};

// ── MC Full Output ──

export type MCOutput = {
  company: string;
  financialYear: string;
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  numRuns: number;
  useCopula: boolean;
  /** Distribution for each financial metric */
  distributions: MCMetricDistribution[];
  /** Raw percentiles for quick access */
  cvaRPercentiles: PercentileSummary;
  ebitdaImpactPercentiles: PercentileSummary;
  dscrPercentiles: PercentileSummary;
  pdPercentiles: PercentileSummary;
  eclPercentiles: PercentileSummary;
  /** Execution time in ms */
  executionTimeMs: number;
};

// ── ICAAP Types ──

export type ICAAPInput = {
  company: string;
  financialYear: string;
  /** Deterministic CVaR from Phase 4 per scenario/horizon */
  deterministicCVaR: { scenarioId: NGFSScenarioId; horizon: string; horizonYear: number; totalClimateVaR: number }[];
  /** MC outputs per scenario/horizon (P99.5 tail) */
  mcOutputs: MCOutput[];
  /** Regulatory minimum capital ratio (default 0.08 = 8%) */
  regulatoryMinimumRatio: number;
  /** Management buffer percentage (default 0.20 = 20% add-on) */
  managementBufferPct: number;
  /** Total risk-weighted assets (USD) */
  riskWeightedAssets: number;
  /** Institution's actual current available capital (USD) */
  currentCapital: number;
};

export type ICAAPScenarioResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Deterministic CVaR */
  baseCVaR: number;
  /** P99.5 from MC distribution */
  p995CVaR: number;
  /** Climate stress capital = P99.5 - base */
  climateStressCapital: number;
  /** Management buffer */
  managementBuffer: number;
  /** Minimum regulatory capital = RWA × minRatio */
  minimumRegulatoryCapital: number;
  /** Total ICAAP capital requirement = minimumRegulatory + climate buffer */
  totalRequiredCapital: number;
  /** ICAAP ratio = currentCapital / totalRequiredCapital */
  icaapRatio: number;
  /** Whether current capital meets the total requirement (ratio >= 1.0) */
  compliant: boolean;
};

export type ICAAPOutput = {
  company: string;
  financialYear: string;
  results: ICAAPScenarioResult[];
  /** Worst-case ICAAP ratio across all scenarios (lowest = most stressed) */
  worstICAAPRatio: number;
  /** Maximum total required capital across all scenarios */
  totalCapitalNeeded: number;
  regulatoryMinimumRatio: number;
  currentCapital: number;
};
