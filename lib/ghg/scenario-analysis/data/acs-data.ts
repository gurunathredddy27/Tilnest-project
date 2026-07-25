import type { PhysicalPeril } from "../calculators/physical-risk-types";

export const ACS_DATA_COLLECTION = "scenario_acs_hazards";

export type ACSHazardDoc = {
  _id?: string;
  region: string; // e.g. "NSW", "QLD", "VIC", "WA", "SA", "TAS", "NT", "ACT", "AU"
  peril: PhysicalPeril;
  scenario: string; // "NGFS_NET_ZERO_2050", "NGFS_DELAYED_TRANSITION", "NGFS_CURRENT_POLICIES"
  year: number; // 2030, 2040, 2050
  baseProbability: number; // 0.0 - 1.0 annual exceedance probability
  intensityMultiplier: number; // e.g. 1.15 = 15% increase in intensity
  expectedDaysInterruption: number; // e.g. 14 days
  /** SA2 geographic code for gridded ACS data */
  sa2Code?: string;
  /** SA2 name */
  sa2Name?: string;
  /** Centroid latitude */
  latitude?: number;
  /** Centroid longitude */
  longitude?: number;
  /** FFDI extreme fire danger days per year (bushfire-specific) */
  ffdiExtremeDays?: number;
  /** FFDI catastrophic fire danger days per year (bushfire-specific) */
  ffdiCatastrophicDays?: number;
  /** Flood depth in metres (flood-specific) */
  floodDepthM?: number;
  /** Flood AEP category (flood-specific) */
  floodAEPCategory?: string;
  /** Provenance tracking */
  source?: "ACS_NCRA" | "ACS_CSV" | "ACS_HARDCODED";
  updatedAt: Date;
};

export type ACSFloodInput = {
  sa2Code: string;
  sa2Name: string;
  region: string;
  latitude: number;
  longitude: number;
  aep05: number; // 1-in-20 year AEP
  aep02: number; // 1-in-50 year AEP
  aep01: number; // 1-in-100 year AEP
  floodDepthM: number;
};

export type ACSFireInput = {
  sa2Code: string;
  sa2Name: string;
  region: string;
  latitude: number;
  longitude: number;
  ffdiExtremeDays: number;
  ffdiCatastrophicDays: number;
  fireSeasonMonths: number;
};

// Regional baseline & projections fallback table based on Australian Climate Service (ACS) National Climate Risk Assessment datasets
export const ACS_REGIONAL_FALLBACKS: Record<
  string, // Region
  Record<
    PhysicalPeril,
    { baseProbability: number; interruptionDays: number; regionalMultiplier: number }
  >
> = {
  NSW: {
    FLOOD: { baseProbability: 0.04, interruptionDays: 14, regionalMultiplier: 1.2 },
    BUSHFIRE: { baseProbability: 0.05, interruptionDays: 10, regionalMultiplier: 1.35 },
    CYCLONE: { baseProbability: 0.005, interruptionDays: 7, regionalMultiplier: 0.5 },
    HEATWAVE: { baseProbability: 0.12, interruptionDays: 5, regionalMultiplier: 1.1 },
    COASTAL_INUNDATION: { baseProbability: 0.02, interruptionDays: 21, regionalMultiplier: 1.25 },
  },
  QLD: {
    FLOOD: { baseProbability: 0.06, interruptionDays: 18, regionalMultiplier: 1.4 },
    BUSHFIRE: { baseProbability: 0.04, interruptionDays: 8, regionalMultiplier: 1.1 },
    CYCLONE: { baseProbability: 0.05, interruptionDays: 14, regionalMultiplier: 1.5 },
    HEATWAVE: { baseProbability: 0.15, interruptionDays: 6, regionalMultiplier: 1.2 },
    COASTAL_INUNDATION: { baseProbability: 0.03, interruptionDays: 21, regionalMultiplier: 1.3 },
  },
  VIC: {
    FLOOD: { baseProbability: 0.03, interruptionDays: 10, regionalMultiplier: 1.1 },
    BUSHFIRE: { baseProbability: 0.06, interruptionDays: 12, regionalMultiplier: 1.45 },
    CYCLONE: { baseProbability: 0.001, interruptionDays: 3, regionalMultiplier: 0.2 },
    HEATWAVE: { baseProbability: 0.10, interruptionDays: 5, regionalMultiplier: 1.0 },
    COASTAL_INUNDATION: { baseProbability: 0.02, interruptionDays: 14, regionalMultiplier: 1.15 },
  },
  WA: {
    FLOOD: { baseProbability: 0.03, interruptionDays: 12, regionalMultiplier: 1.0 },
    BUSHFIRE: { baseProbability: 0.05, interruptionDays: 10, regionalMultiplier: 1.3 },
    CYCLONE: { baseProbability: 0.04, interruptionDays: 12, regionalMultiplier: 1.35 },
    HEATWAVE: { baseProbability: 0.18, interruptionDays: 7, regionalMultiplier: 1.3 },
    COASTAL_INUNDATION: { baseProbability: 0.02, interruptionDays: 14, regionalMultiplier: 1.1 },
  },
  SA: {
    FLOOD: { baseProbability: 0.02, interruptionDays: 7, regionalMultiplier: 0.8 },
    BUSHFIRE: { baseProbability: 0.05, interruptionDays: 10, regionalMultiplier: 1.3 },
    CYCLONE: { baseProbability: 0.001, interruptionDays: 2, regionalMultiplier: 0.1 },
    HEATWAVE: { baseProbability: 0.20, interruptionDays: 8, regionalMultiplier: 1.4 },
    COASTAL_INUNDATION: { baseProbability: 0.015, interruptionDays: 10, regionalMultiplier: 1.0 },
  },
  TAS: {
    FLOOD: { baseProbability: 0.03, interruptionDays: 10, regionalMultiplier: 1.0 },
    BUSHFIRE: { baseProbability: 0.03, interruptionDays: 7, regionalMultiplier: 1.1 },
    CYCLONE: { baseProbability: 0.000, interruptionDays: 0, regionalMultiplier: 0.0 },
    HEATWAVE: { baseProbability: 0.05, interruptionDays: 3, regionalMultiplier: 0.7 },
    COASTAL_INUNDATION: { baseProbability: 0.02, interruptionDays: 14, regionalMultiplier: 1.1 },
  },
  NT: {
    FLOOD: { baseProbability: 0.07, interruptionDays: 21, regionalMultiplier: 1.5 },
    BUSHFIRE: { baseProbability: 0.04, interruptionDays: 7, regionalMultiplier: 1.0 },
    CYCLONE: { baseProbability: 0.06, interruptionDays: 16, regionalMultiplier: 1.6 },
    HEATWAVE: { baseProbability: 0.25, interruptionDays: 10, regionalMultiplier: 1.5 },
    COASTAL_INUNDATION: { baseProbability: 0.03, interruptionDays: 21, regionalMultiplier: 1.3 },
  },
  ACT: {
    FLOOD: { baseProbability: 0.02, interruptionDays: 5, regionalMultiplier: 0.8 },
    BUSHFIRE: { baseProbability: 0.05, interruptionDays: 10, regionalMultiplier: 1.35 },
    CYCLONE: { baseProbability: 0.000, interruptionDays: 0, regionalMultiplier: 0.0 },
    HEATWAVE: { baseProbability: 0.12, interruptionDays: 5, regionalMultiplier: 1.1 },
    COASTAL_INUNDATION: { baseProbability: 0.000, interruptionDays: 0, regionalMultiplier: 0.0 },
  },
};

export const DEFAULT_REGION_FALLBACK = ACS_REGIONAL_FALLBACKS["NSW"];
