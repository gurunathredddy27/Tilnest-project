import type { NGFSScenarioId } from "../types";
import type {
  ICAAPInput,
  ICAAPScenarioResult,
  ICAAPOutput,
  MCOutput,
} from "./monte-carlo-types";

const HORIZON_LABELS: Record<string, string> = {
  SHORT: "2030",
  MEDIUM: "2040",
  LONG: "2050",
};

export function calculateICAAPBuffer(input: ICAAPInput): ICAAPOutput {
  const {
    company,
    financialYear,
    deterministicCVaR,
    mcOutputs,
    regulatoryMinimumRatio,
    managementBufferPct,
    riskWeightedAssets,
    currentCapital,
  } = input;

  const minimumRegulatoryCapital = riskWeightedAssets * regulatoryMinimumRatio;
  const results: ICAAPScenarioResult[] = [];

  for (const det of deterministicCVaR) {
    // Find matching MC output
    const mc = mcOutputs.find(
      (m) => m.scenarioId === det.scenarioId && m.horizon === det.horizon
    );

    const baseCVaR = det.totalClimateVaR;
    // True P99.5 from MC percentile summary
    const p995CVaR = mc?.cvaRPercentiles.p99P5 ?? baseCVaR * 1.5;

    const climateStressCapital = Math.max(0, p995CVaR - baseCVaR);
    const managementBuffer = climateStressCapital * managementBufferPct;

    // Total required = regulatory minimum + climate stress capital + management buffer
    const totalRequiredCapital =
      minimumRegulatoryCapital + climateStressCapital + managementBuffer;

    // ICAAP ratio = actual capital / total required capital
    const icaapRatio =
      totalRequiredCapital > 0
        ? currentCapital / totalRequiredCapital
        : 0;
    const compliant = icaapRatio >= 1.0;

    results.push({
      scenarioId: det.scenarioId,
      horizon: det.horizon as "SHORT" | "MEDIUM" | "LONG",
      horizonYear: det.horizonYear,
      baseCVaR,
      p995CVaR,
      climateStressCapital,
      managementBuffer,
      minimumRegulatoryCapital,
      totalRequiredCapital,
      icaapRatio,
      compliant,
    });
  }

  const worstICAAPRatio = results.reduce(
    (worst, r) => Math.min(worst, r.icaapRatio),
    Infinity
  );

  const totalCapitalNeeded = results.reduce(
    (max, r) => Math.max(max, r.totalRequiredCapital),
    0
  );

  return {
    company,
    financialYear,
    results,
    worstICAAPRatio: worstICAAPRatio === Infinity ? 0 : worstICAAPRatio,
    totalCapitalNeeded,
    regulatoryMinimumRatio,
    currentCapital,
  };
}
