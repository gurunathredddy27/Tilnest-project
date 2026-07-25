export type EnergyType = "PURCHASED_ELECTRICITY" | "STATIONARY_FUEL" | "PURCHASED_HEAT_STEAM_COOLING";

export type EnergyTier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4";

export type BuildingType = "OFFICE" | "WAREHOUSE" | "RETAIL" | "INDUSTRIAL";

export interface EnergyInput {
  energyType: EnergyType;
  tier: EnergyTier;
  billingStartDate: string;
  billingEndDate: string;
  financialYear: string;
  quantity?: number;
  unit?: string;
  supplierEmissionFactor?: number;
  gridAverageFactor?: number;
  emissionFactor?: number;
  facilityPostcode?: string;
  buildingType?: BuildingType;
  floorArea?: number;
  gasFloorArea?: number;
  financialSpend?: number;
  regionalAveragePricePerUnit?: number;
  efOverrides?: Record<string, number>;
}

export interface ProrationResult {
  totalDays: number;
  proratedDays: number;
  factor: number;
}

export interface CBPSResult {
  climateZone: string;
  electricityIntensity: number;
  gasIntensity: number;
  electricityEstimate: number;
  gasEstimate: number;
}

export interface EnergyResult {
  quantity: number;
  estimatedQuantity: number;
  emissionsKgCO2e: number;
  marketBasedEmissions: number;
  locationBasedEmissions: number;
  scope3WTT: number;
  scope3TnD: number;
  totalScope3: number;
  uncertaintyLevel: string;
  proration: ProrationResult;
  cbps?: CBPSResult;
}
