import type { NGFSScenarioId, ScenarioAsset } from "../types";

export type PhysicalPeril = "FLOOD" | "BUSHFIRE" | "CYCLONE" | "HEATWAVE" | "COASTAL_INUNDATION";

export type HEVInput = {
  company: string;
  financialYear: string;
  scenarioId: NGFSScenarioId;
  horizonYear: number;
  assets: ScenarioAsset[];
};

export type PerilDamageResult = {
  peril: PhysicalPeril;
  hazardScore: number; // 0 - 100
  baseProbability: number; // e.g. 0.02 (1 in 50 yr)
  projectedIntensityMultiplier: number; // e.g. 1.35
  vulnerabilityFactor: number; // 0.0 - 1.0 (mean damage ratio)
  mitigationDiscount: number; // e.g. 0.30 (30% risk reduction)
  netVulnerabilityFactor: number; // vulnerabilityFactor * (1 - mitigationDiscount)
  directDamageUSD: number; // replacementValue * netVulnerabilityFactor * probability
  businessInterruptionUSD: number; // dailyRevenue * interruptionDays * probability
  expectedAnnualLossUSD: number; // directDamageUSD + businessInterruptionUSD
};

export type AssetHEVResult = {
  assetId: string;
  assetName: string;
  location: string;
  replacementValue: number;
  dailyRevenueAtRisk: number;
  constructionYear?: number;
  buildingStandard?: string;
  equipmentElevation?: string;
  existingMitigationsCount: number;
  overallRiskScore: number; // 0 - 100
  riskCategory: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
  totalEALUSD: number; // Sum of EAL across perils
  totalExposureUSD: number; // replacementValue + businessInterruptionValue
  mitigationSavingsUSD: number; // Loss prevented by existing mitigations
  perils: PerilDamageResult[];
  primaryPeril: PhysicalPeril;
};

export type PhysicalRiskSummary = {
  company: string;
  financialYear: string;
  scenarioId: NGFSScenarioId;
  horizonYear: number;
  totalAssetValueAtRiskUSD: number;
  totalExpectedAnnualLossUSD: number;
  totalMitigationSavingsUSD: number;
  topExposedAsset: string;
  primaryPerilThreat: PhysicalPeril;
  assetResults: AssetHEVResult[];
};
