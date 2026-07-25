import type { NGFSScenarioId } from "../types";
import type { TransitionVaRResult } from "./transition-risk-types";
import type { PhysicalRiskSummary } from "./physical-risk-types";

// ── Input Types ──

export type FinancialMetricsInput = {
  company: string;
  financialYear: string;
  /** Baseline EBITDA before climate impact (USD) */
  baselineEBITDA: number;
  /** Total outstanding debt (USD) */
  totalDebt: number;
  /** Annual debt service obligation (USD) */
  annualDebtService: number;
  /** Baseline annual revenue before climate impact (USD) */
  baselineRevenue: number;
  /** Loss Given Default — regulatory default 0.45 */
  lgd: number;
  /** Transition VaR results per scenario/horizon from Phase 2 */
  transitionVaR: TransitionVaRResult[];
  /** Physical risk summaries per scenario/horizon from Phase 3 */
  physicalRisk: PhysicalRiskSummary[];
  scenarioIds: NGFSScenarioId[];
};

// ── Output Types: QL1 EBITDA Impact ──

export type EBITDAImpactResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Carbon pricing liability (from transition VaR) */
  carbonLiability: number;
  /** Stranded asset write-down (from transition VaR) */
  strandedAssetLoss: number;
  /** Revenue loss from GDP delta (from transition VaR) */
  revenueAtRisk: number;
  /** Physical expected annual loss */
  physicalEAL: number;
  /** Business interruption from physical risk */
  businessInterruption: number;
  /** Total climate impact on EBITDA */
  totalEBITDAImpact: number;
  /** Climate-adjusted EBITDA */
  adjustedEBITDA: number;
};

// ── Output Types: QL2 Cash-Flow Impact ──

export type CashFlowImpactResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Adjusted revenue after GDP delta */
  adjustedRevenue: number;
  /** Carbon tax outflow */
  carbonTax: number;
  /** Physical repair / recovery cost */
  physicalRepairCost: number;
  /** Total cash-flow impact */
  totalCashFlowImpact: number;
  /** Net cash-flow after climate costs */
  netCashFlow: number;
};

// ── Output Types: QL3 DSCR ──

export type DSCRResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Baseline DSCR (before climate impact) */
  baselineDSCR: number;
  /** Climate-adjusted EBITDA */
  climateAdjustedEBITDA: number;
  /** Climate-adjusted DSCR */
  adjustedDSCR: number;
  /** DSCR deterioration (baseline - adjusted) */
  deterioration: number;
  /** Risk threshold flag */
  riskLevel: "SAFE" | "WARNING" | "DEFAULT_RISK";
};

// ── Output Types: QL4 Probability of Default ──

export type PDResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Total asset value (replacement value sum across portfolio) */
  assetValue: number;
  /** Total debt */
  debt: number;
  /** Asset volatility — baseline */
  baselineVolatility: number;
  /** Climate-adjusted volatility */
  adjustedVolatility: number;
  /** Distance-to-default (Merton) */
  distanceToDefault: number;
  /** Probability of default (0.0 – 1.0) */
  probabilityOfDefault: number;
  /** PD in basis points */
  pdBasisPoints: number;
};

// ── Output Types: QL5 Expected Credit Loss ──

export type ECLResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Probability of default (from QL4) */
  pd: number;
  /** Loss Given Default */
  lgd: number;
  /** Exposure at Default = totalDebt + climateVaR */
  ead: number;
  /** Expected Credit Loss = PD × LGD × EAD */
  ecl: number;
};

// ── Output Types: QL6 Climate VaR ──

export type ClimateVaRResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  /** Carbon liability */
  carbonLiability: number;
  /** Stranded asset loss */
  strandedAssetLoss: number;
  /** Revenue at risk */
  revenueAtRisk: number;
  /** Physical expected annual loss */
  physicalEAL: number;
  /** Total Climate VaR */
  totalClimateVaR: number;
};

// ── Aggregated Output ──

export type FinancialMetricsOutput = {
  company: string;
  financialYear: string;
  /** QL1: EBITDA impact per scenario/horizon */
  ebitdaImpact: EBITDAImpactResult[];
  /** QL2: Cash-flow impact per scenario/horizon */
  cashFlowImpact: CashFlowImpactResult[];
  /** QL3: DSCR per scenario/horizon */
  dscr: DSCRResult[];
  /** QL4: Probability of default per scenario/horizon */
  probabilityOfDefault: PDResult[];
  /** QL5: Expected credit loss per scenario/horizon */
  expectedCreditLoss: ECLResult[];
  /** Summary: worst-case DSCR across all scenarios */
  worstCaseDSCR: DSCRResult | null;
  /** Summary: max PD across all scenarios */
  maxPD: PDResult | null;
  /** Summary: total ECL across all scenarios */
  totalECL: number;
};

export type ClimateVaROutput = {
  company: string;
  financialYear: string;
  /** CVaR per scenario/horizon */
  results: ClimateVaRResult[];
  /** Scenario-weighted CVaR per horizon */
  weightedByHorizon: Record<string, number>;
  /** Maximum CVaR scenario */
  worstScenario: NGFSScenarioId;
};
