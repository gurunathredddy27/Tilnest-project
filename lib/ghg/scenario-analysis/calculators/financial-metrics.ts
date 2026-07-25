import type { NGFSScenarioId } from "../types";
import type { TransitionVaRResult } from "./transition-risk-types";
import type { PhysicalRiskSummary } from "./physical-risk-types";
import type {
  FinancialMetricsInput,
  FinancialMetricsOutput,
  EBITDAImpactResult,
  CashFlowImpactResult,
  DSCRResult,
  PDResult,
  ECLResult,
} from "./financial-metrics-types";
import { HORIZON_YEARS } from "./transition-risk-types";

/** Standard normal CDF approximation (Abramowitz & Stegun) */
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const sign = x >= 0 ? 1 : -1;
  const absX = Math.abs(x) / Math.SQRT2;
  const t = 1.0 / (1.0 + p * absX);
  const erf = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return 0.5 * (1.0 + sign * erf);
}

function mapHorizonYear(year: number): "SHORT" | "MEDIUM" | "LONG" {
  if (year <= 2030) return "SHORT";
  if (year <= 2040) return "MEDIUM";
  return "LONG";
}

function findPhysicalForHorizon(
  physicalRisk: PhysicalRiskSummary[],
  scenarioId: NGFSScenarioId,
  horizonYear: number
): PhysicalRiskSummary | undefined {
  return physicalRisk.find(
    (p) => p.scenarioId === scenarioId && p.horizonYear === horizonYear
  );
}

function findTransitionForHorizon(
  transitionVaR: TransitionVaRResult[],
  scenarioId: NGFSScenarioId,
  horizonYear: number
): TransitionVaRResult | undefined {
  return transitionVaR.find(
    (t) => t.scenarioId === scenarioId && t.horizonYear === horizonYear
  );
}

// ── QL1: EBITDA Impact ──

function computeEBITDAImpact(
  tr: TransitionVaRResult,
  pr: PhysicalRiskSummary | undefined
): EBITDAImpactResult {
  const carbonLiability = tr.carbonLiability;
  const strandedAssetLoss = tr.strandedAssetValue;
  const revenueAtRisk = tr.revenueAtRisk;

  // Physical expected annual loss — split into direct damage and business interruption
  // totalExpectedAnnualLossUSD = directDamage + BI (per PerilDamageResult.expectedAnnualLossUSD)
  const totalEAL = pr?.totalExpectedAnnualLossUSD ?? 0;
  const businessInterruption = pr
    ? pr.assetResults.reduce((sum, a) => {
        const biPeril = a.perils.reduce((s, p) => s + p.businessInterruptionUSD, 0);
        return sum + biPeril;
      }, 0)
    : 0;
  const physicalEAL = totalEAL - businessInterruption; // Direct damage only

  const totalEBITDAImpact = carbonLiability + strandedAssetLoss + revenueAtRisk + physicalEAL + businessInterruption;

  return {
    scenarioId: tr.scenarioId,
    horizon: tr.horizon,
    horizonYear: tr.horizonYear,
    carbonLiability,
    strandedAssetLoss,
    revenueAtRisk,
    physicalEAL,
    businessInterruption,
    totalEBITDAImpact,
    adjustedEBITDA: 0, // filled in caller with baseline
  };
}

// ── QL2: Cash-Flow Impact ──

function computeCashFlowImpact(
  ebitda: EBITDAImpactResult,
  baselineRevenue: number
): CashFlowImpactResult {
  const gdpDeltaFraction = ebitda.revenueAtRisk / (baselineRevenue || 1);
  const adjustedRevenue = baselineRevenue * (1 - Math.min(gdpDeltaFraction, 0.5));
  const carbonTax = ebitda.carbonLiability;
  const physicalRepairCost = ebitda.physicalEAL + ebitda.businessInterruption;
  const totalCashFlowImpact = carbonTax + physicalRepairCost + ebitda.strandedAssetLoss;
  const netCashFlow = adjustedRevenue - totalCashFlowImpact;

  return {
    scenarioId: ebitda.scenarioId,
    horizon: ebitda.horizon,
    horizonYear: ebitda.horizonYear,
    adjustedRevenue,
    carbonTax,
    physicalRepairCost,
    totalCashFlowImpact,
    netCashFlow,
  };
}

// ── QL3: DSCR ──

function computeDSCR(
  ebitda: EBITDAImpactResult,
  baselineEBITDA: number,
  annualDebtService: number
): DSCRResult {
  const baselineDSCR = annualDebtService > 0 ? baselineEBITDA / annualDebtService : 0;
  const climateAdjustedEBITDA = baselineEBITDA - ebitda.totalEBITDAImpact;
  const adjustedDSCR = annualDebtService > 0 ? climateAdjustedEBITDA / annualDebtService : 0;
  const deterioration = baselineDSCR - adjustedDSCR;

  let riskLevel: "SAFE" | "WARNING" | "DEFAULT_RISK" = "SAFE";
  if (adjustedDSCR < 1.0) riskLevel = "DEFAULT_RISK";
  else if (adjustedDSCR < 1.2) riskLevel = "WARNING";

  return {
    scenarioId: ebitda.scenarioId,
    horizon: ebitda.horizon,
    horizonYear: ebitda.horizonYear,
    baselineDSCR,
    climateAdjustedEBITDA,
    adjustedDSCR,
    deterioration,
    riskLevel,
  };
}

// ── QL4: Probability of Default (Merton Model) ──

function computePD(
  dscr: DSCRResult,
  totalAssetValue: number,
  totalDebt: number,
  totalEAL: number
): PDResult {
  const T = 1; // 1-year horizon
  const baseVolatility = 0.25; // 25% — standard assumption
  // Climate volatility shock: scale by EAL / asset value (capped at +50%)
  const climateVolShock = Math.min(totalEAL / (totalAssetValue || 1), 0.5);
  const adjustedVolatility = baseVolatility + climateVolShock;

  const assetValue = totalAssetValue;
  const debt = totalDebt;
  const mu = 0.05; // expected asset return
  const sigma = adjustedVolatility;

  // Merton distance-to-default
  const dd = (Math.log(assetValue / debt) + (mu - 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const pd = 1 - normalCDF(dd);
  const pdBasisPoints = Math.round(pd * 10000);

  return {
    scenarioId: dscr.scenarioId,
    horizon: dscr.horizon,
    horizonYear: dscr.horizonYear,
    assetValue,
    debt,
    baselineVolatility: baseVolatility,
    adjustedVolatility,
    distanceToDefault: dd,
    probabilityOfDefault: pd,
    pdBasisPoints,
  };
}

// ── QL5: Expected Credit Loss ──

function computeECL(
  pd: PDResult,
  lgd: number,
  climateVaR: number,
  totalDebt: number
): ECLResult {
  const ead = totalDebt + climateVaR;
  const ecl = pd.probabilityOfDefault * lgd * ead;

  return {
    scenarioId: pd.scenarioId,
    horizon: pd.horizon,
    horizonYear: pd.horizonYear,
    pd: pd.probabilityOfDefault,
    lgd,
    ead,
    ecl,
  };
}

// ── Main Calculator ──

export function calculateFinancialMetrics(
  input: FinancialMetricsInput
): FinancialMetricsOutput {
  const {
    baselineEBITDA,
    totalDebt,
    annualDebtService,
    baselineRevenue,
    lgd,
    transitionVaR,
    physicalRisk,
    scenarioIds,
  } = input;

  const ebitdaImpact: EBITDAImpactResult[] = [];
  const cashFlowImpact: CashFlowImpactResult[] = [];
  const dscrResults: DSCRResult[] = [];
  const pdResults: PDResult[] = [];
  const eclResults: ECLResult[] = [];

  const horizonYears = Object.values(HORIZON_YEARS);

  for (const scenarioId of scenarioIds) {
    for (const horizonYear of horizonYears) {
      const horizon = mapHorizonYear(horizonYear);
      const tr = findTransitionForHorizon(transitionVaR, scenarioId, horizonYear);
      const pr = findPhysicalForHorizon(physicalRisk, scenarioId, horizonYear);

      if (!tr) continue;

      const ebitda = computeEBITDAImpact(tr, pr);
      ebitda.adjustedEBITDA = baselineEBITDA - ebitda.totalEBITDAImpact;
      ebitdaImpact.push(ebitda);

      const cf = computeCashFlowImpact(ebitda, baselineRevenue);
      cashFlowImpact.push(cf);

      const d = computeDSCR(ebitda, baselineEBITDA, annualDebtService);
      dscrResults.push(d);

      const totalAssetValue = pr
        ? pr.assetResults.reduce((sum, a) => sum + a.replacementValue, 0)
        : 0;
      const totalEAL = pr?.totalExpectedAnnualLossUSD ?? 0;
      const p = computePD(d, totalAssetValue, totalDebt, totalEAL);
      pdResults.push(p);

      const ecl = computeECL(p, lgd, tr.totalVaR, totalDebt);
      eclResults.push(ecl);
    }
  }

  const worstCaseDSCR = dscrResults.reduce(
    (worst, d) => (!worst || d.adjustedDSCR < worst.adjustedDSCR ? d : worst),
    null as DSCRResult | null
  );

  const maxPD = pdResults.reduce(
    (worst, p) => (!worst || p.probabilityOfDefault > worst.probabilityOfDefault ? p : worst),
    null as PDResult | null
  );

  const totalECL = eclResults.reduce((sum, e) => sum + e.ecl, 0);

  return {
    company: input.company,
    financialYear: input.financialYear,
    ebitdaImpact,
    cashFlowImpact,
    dscr: dscrResults,
    probabilityOfDefault: pdResults,
    expectedCreditLoss: eclResults,
    worstCaseDSCR,
    maxPD,
    totalECL,
  };
}
