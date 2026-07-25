import type { CBPSResult, BuildingType } from "../types";
import {
  CBPS_ELECTRICAL_MATRIX,
  CBPS_GAS_MATRIX,
  TIER3_FALLBACK_ELECTRICITY_INTENSITY,
  TIER3_FALLBACK_GAS_INTENSITY,
} from "../constants";

export function mapPostcodeToClimateZone(postcode: string): string {
  const p = Number(postcode || 0);
  if (p >= 1000 && p < 2000) return "ZONE_1";
  if (p >= 2000 && p < 3000) return "ZONE_2";
  if (p >= 3000 && p < 4000) return "ZONE_3";
  if (p >= 4000 && p < 5000) return "ZONE_4";
  if (p >= 5000 && p < 6000) return "ZONE_5";
  if (p >= 6000 && p < 7000) return "ZONE_6";
  return "ZONE_7";
}

export function getCBPSIntensity(
  buildingType: string,
  climateZone: string,
  isElectricity: boolean
): number {
  const matrix = isElectricity ? CBPS_ELECTRICAL_MATRIX : CBPS_GAS_MATRIX;
  const fallback = isElectricity ? TIER3_FALLBACK_ELECTRICITY_INTENSITY : TIER3_FALLBACK_GAS_INTENSITY;
  return matrix?.[buildingType]?.[climateZone] ?? fallback;
}

export function calculateCBPS(
  facilityPostcode: string,
  buildingType: BuildingType,
  floorArea: number,
  gasFloorArea: number
): CBPSResult {
  const climateZone = mapPostcodeToClimateZone(facilityPostcode);
  const electricityIntensity = getCBPSIntensity(buildingType, climateZone, true);
  const gasIntensity = getCBPSIntensity(buildingType, climateZone, false);
  const electricityEstimate = floorArea * electricityIntensity;
  const gasEstimate = gasFloorArea * gasIntensity;

  return { climateZone, electricityIntensity, gasIntensity, electricityEstimate, gasEstimate };
}
