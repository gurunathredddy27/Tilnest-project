export type WaterSource = "MUNICIPAL" | "GROUNDWATER" | "SURFACE_WATER" | "HARVESTED_RAINWATER" | "RECYCLED_WATER";
export type WaterTier = "TIER_1" | "TIER_2" | "TIER_3";

export const WATER_SOURCE_LABELS: Record<WaterSource, string> = {
  MUNICIPAL: "Municipal / Utility",
  GROUNDWATER: "Groundwater (bore/well)",
  SURFACE_WATER: "Surface Water (river/lake)",
  HARVESTED_RAINWATER: "Harvested Rainwater",
  RECYCLED_WATER: "Recycled / Reclaimed Water",
};

export const TIER_LABELS: Record<WaterTier, string> = {
  TIER_1: "Tier 1 — Provider-Reported",
  TIER_2: "Tier 2 — Volume-Based",
  TIER_3: "Tier 3 — Spend-Based",
};

export const TIER_DESCRIPTIONS: Record<WaterTier, string> = {
  TIER_1: "Use provider-reported water consumption and emissions data",
  TIER_2: "Calculate from water volume (m³) × emission factors for supply and treatment",
  TIER_3: "Estimate from water spending × EEIO emission factor",
};

export type WaterInput = {
  company: string;
  financialYear: string;
  tier: WaterTier;
  monthsActive: number;
  label?: string;
  source: WaterSource;
  isDraft?: boolean;
  efOverrides?: Record<string, number>;
  tier1?: WaterTier1Input;
  tier2?: WaterTier2Input;
  tier3?: WaterTier3Input;
};

export type WaterTier1Input = {
  providerName: string;
  totalVolumeM3: number;
  providerReportedCO2e?: number;
  evidenceUrl?: string;
};

export type WaterTier2Input = {
  totalVolumeM3: number;
  waterDischargedM3?: number;
  supplyEmissionFactor?: number;
  treatmentEmissionFactor?: number;
};

export type WaterTier3Input = {
  totalSpend: number;
  currency: string;
  spendPeriodMonths: number;
  eeioEmissionFactor?: number;
};

export type WaterResult = {
  scope3CO2e: number;
  totalVolumeM3: number;
  tier: WaterTier;
  tierBreakdown?: Record<string, number>;
  efMetadata?: any[];
};

export type WaterTier1Result = WaterResult & {
  providerName: string;
  providerReportedCO2e: number;
};

export type WaterTier2Result = WaterResult & {
  supplyCO2e: number;
  treatmentCO2e: number;
  waterDischargedM3: number;
};

export type WaterTier3Result = WaterResult & {
  eeioEmissionFactor: number;
  deflatedSpend: number;
};