import { LOCATION_BASED_EF, MARKET_BASED_EF } from "../constants";
import type { EnergyType } from "../types";
import { efService } from "@/lib/ghg/ef-service";

function getEnergySubcategory(energyType: EnergyType): string {
  const map: Record<string, string> = {
    PURCHASED_ELECTRICITY: "PURCHASED_ELECTRICITY_LOCATION",
    STATIONARY_FUEL: "STATIONARY_FUEL",
    PURCHASED_HEAT_STEAM_COOLING: "PURCHASED_HEAT_STEAM_COOLING",
  };
  return map[energyType] || "PURCHASED_ELECTRICITY_LOCATION";
}

export async function calculateEmissions(
  quantity: number,
  energyType: EnergyType,
  supplierEmissionFactor?: number,
  gridAverageFactor?: number,
  emissionFactor?: number,
  tier?: string,
  efOverrides?: Record<string, number>
): Promise<{ marketBasedEmissions: number; locationBasedEmissions: number; emissionsKgCO2e: number; efMetadata?: any }> {
  const locationSubcategory = getEnergySubcategory(energyType);
  const locationEmission = await efService.getFactor({ category: "GRID_EF", subcategory: locationSubcategory, region: "GLOBAL" });
  const locationFactor = efOverrides?.["GRID_EF"] ?? gridAverageFactor ?? locationEmission?.value ?? LOCATION_BASED_EF[energyType] ?? 0.82;
  const locationBasedEmissions = quantity * locationFactor;

  let marketBasedEmissions: number;
  if (tier === "TIER_1" && supplierEmissionFactor) {
    marketBasedEmissions = quantity * supplierEmissionFactor;
  } else {
    const marketSubcategory = energyType === "PURCHASED_ELECTRICITY" ? "PURCHASED_ELECTRICITY_MARKET" : locationSubcategory;
    const marketEmission = await efService.getFactor({ category: "GRID_EF", subcategory: marketSubcategory, region: "GLOBAL" });
    const marketFactor = efOverrides?.["GRID_EF"] ?? emissionFactor ?? marketEmission?.value ?? MARKET_BASED_EF[energyType] ?? 0.75;
    marketBasedEmissions = quantity * marketFactor;
  }

  const emissionsKgCO2e = marketBasedEmissions;

  return {
    marketBasedEmissions,
    locationBasedEmissions,
    emissionsKgCO2e,
    efMetadata: {
      location: locationEmission ? { source: locationEmission.source, version: locationEmission.version, value: locationFactor } : undefined,
    },
  };
}
