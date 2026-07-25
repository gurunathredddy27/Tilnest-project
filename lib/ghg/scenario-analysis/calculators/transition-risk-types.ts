import type { NGFSScenarioId, ScenarioAsset } from "../types";

export type DataSource = "NGFS" | "IEA";

export type TRCalculationInput = {
  company: string;
  financialYear: string;
  scenarioId: NGFSScenarioId;
  scope1Emissions: number;
  scope2Emissions: number;
  assets: ScenarioAsset[];
  dataSource?: DataSource;
};

export type CarbonPriceResult = {
  scenarioId: NGFSScenarioId;
  year: number;
  carbonPrice: number;
  scope1Liability: number;
  scope2Liability: number;
  totalLiability: number;
};

export type EnergyTransitionResult = {
  scenarioId: NGFSScenarioId;
  assetId: string;
  assetName: string;
  energySourceDependency: string;
  transitionRisk: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
};

export type StrandedAssetResult = {
  scenarioId: NGFSScenarioId;
  assetId: string;
  assetName: string;
  retirementYear: number;
  constructionYear: number | undefined;
  usefulLifeRemaining: number;
  replacementValue: number | undefined;
  strandedValue: number;
  isStranded: boolean;
};

export type RevenueAtRiskResult = {
  scenarioId: NGFSScenarioId;
  year: number;
  gdpDeltaPercent: number;
  revenueExposure: number;
  revenueAtRisk: number;
};

export type TransitionVaRResult = {
  scenarioId: NGFSScenarioId;
  horizon: "SHORT" | "MEDIUM" | "LONG";
  horizonYear: number;
  carbonLiability: number;
  strandedAssetValue: number;
  revenueAtRisk: number;
  totalVaR: number;
};

export type TransitionRiskOutput = {
  carbonPriceResults: CarbonPriceResult[];
  energyTransitionResults: EnergyTransitionResult[];
  strandedAssetResults: StrandedAssetResult[];
  revenueAtRiskResults: RevenueAtRiskResult[];
  transitionVaR: TransitionVaRResult[];
  scenarioId: NGFSScenarioId;
  company: string;
  financialYear: string;
};

export const HORIZON_YEARS: Record<string, number> = {
  SHORT: 2030,
  MEDIUM: 2040,
  LONG: 2050,
};

export const SCENARIO_NGFS_MAP: Record<string, string> = {
  NGFS_NET_ZERO_2050: "Net Zero 2050",
  NGFS_DELAYED_TRANSITION: "Delayed Transition",
  NGFS_CURRENT_POLICIES: "Current Policies",
  NGFS_NDCS: "Nationally Determined Contributions",
  NGFS_BELOW_2C: "Below 2°C",
};