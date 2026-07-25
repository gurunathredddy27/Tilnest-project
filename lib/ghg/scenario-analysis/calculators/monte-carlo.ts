import type { NGFSScenarioId } from "../types";
import type { TransitionVaRResult } from "./transition-risk-types";
import type { PhysicalRiskSummary } from "./physical-risk-types";
import type {
  MCInput,
  MCOutput,
  MCRunResult,
  MCMetricDistribution,
  PercentileSummary,
  DistributionSpec,
  RiskVariable,
} from "./monte-carlo-types";
import { RISK_VARIABLES as ALL_RISK_VARS } from "./monte-carlo-types";
import {
  choleskyDecomposition,
  boxMullerNormal,
  correlatedNormals,
  inverseNormalCDF,
  getDefaultCorrelationMatrix,
  validateCorrelationMatrix,
} from "./copula";
import { HORIZON_YEARS } from "./transition-risk-types";

const MAX_RUNS = 100000;
const DEFAULT_RUNS = 10000;

// ── Seeded PRNG (mulberry32) ──
// 32-bit PRNG with good statistical properties for Monte Carlo.
// Produces identical sequences for the same seed.

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Default Distribution Parameters ──
// Derived from deterministic Phase 2/3 outputs — mean centers on deterministic value,
// stddev reflects parameter uncertainty.

function buildDefaultDistributions(
  transitionVaR: TransitionVaRResult[],
  physicalRisk: PhysicalRiskSummary[],
  horizons: ("SHORT" | "MEDIUM" | "LONG")[]
): Record<RiskVariable, DistributionSpec> {
  // Use the worst (highest) horizon as the center for distributions
  const worstTR = horizons
    .map((h) => transitionVaR.find((t) => t.horizon === h))
    .filter(Boolean)
    .reduce((w, t) => (!w || (t!.totalVaR > w.totalVaR) ? t : w), undefined as TransitionVaRResult | undefined);

  const worstPR = horizons
    .map((h) => physicalRisk.find((p) => p.horizonYear === HORIZON_YEARS[h]))
    .filter(Boolean)
    .reduce((w, p) => (!w || (p!.totalExpectedAnnualLossUSD > w.totalExpectedAnnualLossUSD) ? p : w), undefined as PhysicalRiskSummary | undefined);

  const carbonCenter = worstTR?.carbonLiability ?? 100000;
  const strandedCenter = worstTR?.strandedAssetValue ?? 500000;
  const revenueCenter = worstTR?.revenueAtRisk ?? 200000;
  const ealCenter = worstPR?.totalExpectedAnnualLossUSD ?? 300000;
  const biCenter = worstPR
    ? worstPR.assetResults.reduce((sum, a) => sum + a.perils.reduce((s, p) => s + p.businessInterruptionUSD, 0), 0)
    : 150000;

  return {
    carbonLiability: {
      type: "LOG_NORMAL",
      mean: Math.log(carbonCenter || 1),
      stddev: 0.30,
      min: 0,
    },
    strandedAssetValue: {
      type: "BETA",
      mean: 0.30, // fraction of assets stranded (centered at 30%)
      stddev: 0.15,
      alpha: 2,
      beta: 5,
      min: 0,
      max: 1,
    },
    revenueAtRisk: {
      type: "NORMAL",
      mean: revenueCenter,
      stddev: revenueCenter * 0.20,
      min: 0,
    },
    physicalEAL: {
      type: "LOG_NORMAL",
      mean: Math.log(ealCenter || 1),
      stddev: 0.40,
      min: 0,
    },
    businessInterruption: {
      type: "LOG_NORMAL",
      mean: Math.log(biCenter || 1),
      stddev: 0.35,
      min: 0,
    },
    interestRateShock: {
      type: "NORMAL",
      mean: 0,
      stddev: 0.02,
      min: -0.05,
      max: 0.10,
    },
  };
}

// ── Sample from a distribution using inverse CDF ──

function sampleFromDistribution(
  spec: DistributionSpec,
  uniformSample: number
): number {
  let raw: number;
  switch (spec.type) {
    case "NORMAL": {
      const z = inverseNormalCDF(uniformSample);
      raw = spec.mean + spec.stddev * z;
      break;
    }
    case "LOG_NORMAL": {
      const z = inverseNormalCDF(uniformSample);
      raw = Math.exp(spec.mean + spec.stddev * z);
      break;
    }
    case "BETA": {
      // Derive alpha/beta from mean and stddev if not explicitly provided
      let alpha: number;
      let beta: number;
      if (spec.alpha !== undefined && spec.beta !== undefined) {
        alpha = spec.alpha;
        beta = spec.beta;
      } else {
        // Method of moments: α = m(m(1-m)/v - 1), β = (1-m)(m(1-m)/v - 1)
        const m = Math.max(0.001, Math.min(0.999, spec.mean));
        const v = Math.max(1e-6, spec.stddev * spec.stddev);
        const s = (m * (1 - m)) / v - 1;
        alpha = s > 0 ? Math.max(1, m * s) : 2;
        beta = s > 0 ? Math.max(1, (1 - m) * s) : 5;
      }
      const mean = alpha / (alpha + beta);
      const variance =
        (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1));
      const sigma = Math.sqrt(variance);
      const z = inverseNormalCDF(uniformSample);
      raw = mean + sigma * z;
      break;
    }
    case "UNIFORM": {
      const min = spec.min ?? 0;
      const max = spec.max ?? 1;
      raw = min + (max - min) * uniformSample;
      break;
    }
    default:
      raw = spec.mean;
  }
  // Apply bounds
  if (spec.min !== undefined) raw = Math.max(spec.min, raw);
  if (spec.max !== undefined) raw = Math.min(spec.max, raw);
  return raw;
}

// ── Compute financial metrics for a single MC run ──

function computeRunMetrics(
  sampled: Record<RiskVariable, number>,
  baselineEBITDA: number,
  totalDebt: number,
  annualDebtService: number,
  baselineRevenue: number,
  lgd: number,
  replacementValue: number
): Omit<MCRunResult, "runIndex"> {
  const carbonLiability = sampled.carbonLiability;
  const strandedAssetLoss = sampled.strandedAssetValue * replacementValue;
  const revenueAtRisk = sampled.revenueAtRisk;
  const physicalEAL = sampled.physicalEAL;
  const businessInterruption = sampled.businessInterruption;

  const totalEBITDAImpact =
    carbonLiability +
    strandedAssetLoss +
    revenueAtRisk +
    physicalEAL +
    businessInterruption;
  const adjustedEBITDA = baselineEBITDA - totalEBITDAImpact;

  const annualDebtServiceSafe = annualDebtService > 0 ? annualDebtService : 1;
  const adjustedDSCR = adjustedEBITDA / annualDebtServiceSafe;

  // Merton PD
  const T = 1;
  const baseVol = 0.25;
  const climateVolShock =
    replacementValue > 0
      ? Math.min(physicalEAL / replacementValue, 0.5)
      : 0.5;
  const adjustedVol = baseVol + climateVolShock;
  const mu = 0.05;
  const dd =
    replacementValue > 0 && totalDebt > 0
      ? (Math.log(replacementValue / totalDebt) +
          (mu - 0.5 * adjustedVol * adjustedVol) * T) /
        (adjustedVol * Math.sqrt(T))
      : -10;
  const pd = 1 - normalCDF(dd);

  const ead =
    totalDebt +
    carbonLiability +
    strandedAssetLoss +
    revenueAtRisk +
    physicalEAL;
  const ecl = pd * lgd * ead;

  const totalClimateVaR =
    carbonLiability + strandedAssetLoss + revenueAtRisk + physicalEAL;

  return {
    sampledCarbonLiability: carbonLiability,
    sampledStrandedValue: sampled.strandedAssetValue,
    sampledRevenueAtRisk: revenueAtRisk,
    sampledPhysicalEAL: physicalEAL,
    sampledBusinessInterruption: businessInterruption,
    sampledInterestRateShock: sampled.interestRateShock,
    ebitdaImpact: totalEBITDAImpact,
    adjustedEBITDA,
    adjustedDSCR,
    probabilityOfDefault: pd,
    expectedCreditLoss: ecl,
    totalClimateVaR,
  };
}

// ── Normal CDF (reused from financial-metrics.ts) ──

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
  const erf =
    1.0 -
    (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) *
      t *
      Math.exp(-absX * absX);
  return 0.5 * (1.0 + sign * erf);
}

// ── Percentile computation ──
// Uses linear interpolation (Type 7 quantile) — accurate to within one order statistic.

function computePercentiles(sorted: number[]): PercentileSummary {
  const n = sorted.length;
  const percentile = (p: number) => {
    const idx = (p / 100) * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };

  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  const variance = sorted.reduce((s, v) => s + (v - mean) ** 2, 0) / n;

  return {
    p5: percentile(5),
    p25: percentile(25),
    p50: percentile(50),
    p75: percentile(75),
    p95: percentile(95),
    p99P5: percentile(99.5),
    mean,
    stddev: Math.sqrt(variance),
    min: sorted[0],
    max: sorted[n - 1],
  };
}

// ── Histogram computation ──

function computeHistogram(sorted: number[], bins: number = 20): [number, number][] {
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (max === min) return [[min, sorted.length]];
  const binWidth = (max - min) / bins;
  const result: [number, number][] = [];
  let idx = 0;
  for (let b = 0; b < bins; b++) {
    const binStart = min + b * binWidth;
    const binEnd = binStart + binWidth;
    let count = 0;
    while (idx < sorted.length && sorted[idx] < binEnd) {
      count++;
      idx++;
    }
    result.push([binStart, count]);
  }
  // Add remaining to last bin
  if (idx < sorted.length) {
    result[result.length - 1][1] += sorted.length - idx;
  }
  return result;
}

// ── Main Monte Carlo Engine ──

export function runMonteCarlo(input: MCInput): MCOutput {
  const startTime = performance.now();
  const TIMEOUT_MS = 30000;

  const {
    company,
    financialYear,
    scenarioId,
    numRuns: rawNumRuns,
    useCopula,
    baselineEBITDA,
    totalDebt,
    annualDebtService,
    baselineRevenue,
    lgd,
    transitionVaR,
    physicalRisk,
    horizons,
  } = input;

  const effectiveRuns = Math.min(Math.max(rawNumRuns || DEFAULT_RUNS, 100), MAX_RUNS);

  const distributions: Record<RiskVariable, DistributionSpec> =
    (input.distributions as Record<RiskVariable, DistributionSpec>) ??
    buildDefaultDistributions(transitionVaR, physicalRisk, horizons);
  const corrMatrix = input.correlationMatrix ?? getDefaultCorrelationMatrix();

  // Initialize random number generator — seeded if seed provided, else Math.random
  const random: () => number =
    input.seed !== undefined ? mulberry32(input.seed) : Math.random;

  // Pre-compute Cholesky if using copula — validate matrix first
  let choleskyL: number[][] | null = null;
  if (useCopula) {
    if (!validateCorrelationMatrix(corrMatrix)) {
      throw new Error(
        "Correlation matrix validation failed: must be symmetric with unit diagonal and entries in [-1, 1]."
      );
    }
    choleskyL = choleskyDecomposition(corrMatrix);
  }

  // Get replacement value from physical risk for stranded asset scaling
  const totalReplacementValue =
    physicalRisk.length > 0
      ? physicalRisk[0].assetResults.reduce(
          (s, a) => s + a.replacementValue,
          0
        )
      : 1000000;

  // Only simulate the first requested horizon (others are unused downstream)
  const primaryHorizon = horizons[0] || "LONG";
  const runs: MCRunResult[] = [];

  for (let i = 0; i < effectiveRuns; i++) {
    if (i % 100 === 0 && Date.now() - startTime > TIMEOUT_MS) {
      console.warn(`Monte Carlo simulation timed out after ${i} runs`);
      break;
    }
    const sampled: Record<RiskVariable, number> = {} as Record<
      RiskVariable,
      number
    >;

    if (useCopula && choleskyL) {
      // Generate independent normals and correlate via Cholesky factor
      const zIndependent = ALL_RISK_VARS.map(() =>
        boxMullerNormal(random)
      );
      const zCorrelated = correlatedNormals(choleskyL, zIndependent);
      // Transform to uniform via Φ(z) then to target distribution
      for (let v = 0; v < ALL_RISK_VARS.length; v++) {
        const uniformSample = normalCDF(zCorrelated[v]);
        sampled[ALL_RISK_VARS[v]] = sampleFromDistribution(
          distributions[ALL_RISK_VARS[v]],
          uniformSample
        );
      }
    } else {
      // Independent sampling
      for (const v of ALL_RISK_VARS) {
        const uniformSample = random();
        sampled[v] = sampleFromDistribution(distributions[v], uniformSample);
      }
    }

    const metrics = computeRunMetrics(
      sampled,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
      totalReplacementValue
    );

    runs.push({ runIndex: i, ...metrics });
  }

  // Compute distributions for each metric
  const metricDistributions: MCMetricDistribution[] = [];
  const metricExtractors: [string, (r: MCRunResult) => number][] = [
    ["Climate VaR", (r) => r.totalClimateVaR],
    ["EBITDA Impact", (r) => r.ebitdaImpact],
    ["DSCR", (r) => r.adjustedDSCR],
    ["Probability of Default", (r) => r.probabilityOfDefault],
    ["Expected Credit Loss", (r) => r.expectedCreditLoss],
  ];

  for (const [name, extractor] of metricExtractors) {
    const values = runs.map(extractor).sort((a, b) => a - b);
    metricDistributions.push({
      metricName: name,
      percentiles: computePercentiles(values),
      histogram: computeHistogram(values),
    });
  }

  const cvaRValues = runs.map((r) => r.totalClimateVaR).sort((a, b) => a - b);
  const ebitdaValues = runs.map((r) => r.ebitdaImpact).sort((a, b) => a - b);
  const dscrValues = runs.map((r) => r.adjustedDSCR).sort((a, b) => a - b);
  const pdValues = runs.map((r) => r.probabilityOfDefault).sort((a, b) => a - b);
  const eclValues = runs.map((r) => r.expectedCreditLoss).sort((a, b) => a - b);

  const endTime = performance.now();

  return {
    company,
    financialYear,
    scenarioId,
    horizon: primaryHorizon,
    horizonYear: HORIZON_YEARS[primaryHorizon],
    numRuns: effectiveRuns,
    useCopula,
    distributions: metricDistributions,
    cvaRPercentiles: computePercentiles(cvaRValues),
    ebitdaImpactPercentiles: computePercentiles(ebitdaValues),
    dscrPercentiles: computePercentiles(dscrValues),
    pdPercentiles: computePercentiles(pdValues),
    eclPercentiles: computePercentiles(eclValues),
    executionTimeMs: Math.round(endTime - startTime),
  };
}
