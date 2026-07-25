import { efService } from "@/lib/ghg/ef-service";

export type Tier = "TIER_1" | "TIER_2" | "TIER_3";
export type FranchiseOperator = "COMPANY_OWNED" | "FRANCHISED";
export type RoutingDestination = "SCOPE_1_2" | "SCOPE_3_CAT_14";
export type FranchiseType = "RETAIL_DRY_GOODS" | "FOOD_SERVICE_QSR" | "SERVICES_GYM" | "OTHER";
export type FranchiseSector = "FOOD_SERVICE" | "RETAIL" | "HEALTH_FITNESS" | "BUSINESS_SERVICES" | "OTHER";

export type FranchiseInput = {
  operator: FranchiseOperator;
  monthsActive: number;
  tier: Tier;
  efOverrides?: Record<string, number>;
  energyKWh?: number;
  gridEF?: number;
  gasKWh?: number;
  gasEF?: number;
  fleetFuelLitres?: number;
  fleetFuelEF?: number;
  refrigerantKg?: number;
  gwp?: number;
  evidenceUrl?: string;
  reportedScope3?: number;
  franchisePostcode?: string;
  floorAreaSqm?: number;
  deliveryVehicleCount?: number;
  franchiseType?: FranchiseType;
  grossRevenue?: number;
  currency?: string;
  spendYear?: number;
  sector?: FranchiseSector;
};

export type Tier1Result = {
  meteredEmissions: number;
  refrigerantEmissions: number;
  reportedScope3Added: number;
  metadata: any;
};

export type Tier2Result = {
  facilityEmissions: number;
  fleetEmissions: number;
  fugitiveEmissions: number;
  industryIntensityFactor: number;
  metadata: any;
};

export type Tier3Result = {
  deflatedRevenue: number;
  eeioFactor: number;
  highUncertainty: boolean;
  metadata: any;
};

export type FranchiseResult = {
  routingDestination: RoutingDestination;
  tier: Tier;
  scope3CO2e: number;
  scope1_2CO2e: number;
  monthsActive: number;
  prorationMultiplier: number;
  tier1Result?: Tier1Result;
  tier2Result?: Tier2Result;
  tier3Result?: Tier3Result;
  metadata: any;
};

const INDUSTRY_INTENSITY: Record<FranchiseType, number> = {
  RETAIL_DRY_GOODS: 0.035,
  FOOD_SERVICE_QSR: 0.055,
  SERVICES_GYM: 0.030,
  OTHER: 0.035,
};

const AVG_COMMERCIAL_VAN_EMISSIONS = 4.5;

const QSR_REFRIGERANT_CHARGE_PER_SQM = 0.12;
const QSR_ANNUAL_LEAK_RATE = 0.25;
const QSR_DEFAULT_GWP = 2088;

const SECTOR_EEIO: Record<FranchiseSector, number> = {
  FOOD_SERVICE: 0.00032,
  RETAIL: 0.00028,
  HEALTH_FITNESS: 0.00022,
  BUSINESS_SERVICES: 0.00020,
  OTHER: 0.00025,
};

const INFLATION_INDICES: Record<string, number> = {
  "2026": 0.85, "2025": 0.88, "2024": 0.92, "2023": 0.96,
  "2022": 1.00, "2021": 1.04, "2020": 1.07,
};

export function routeFranchise(operator: FranchiseOperator): { destination: RoutingDestination } {
  if (operator === "COMPANY_OWNED") {
    return { destination: "SCOPE_1_2" };
  }
  return { destination: "SCOPE_3_CAT_14" };
}

function prorationMultiplier(monthsActive: number): number {
  return Math.max(0, Math.min(12, monthsActive)) / 12;
}

function deflateToBaseYear(amount: number, spendYear: number): number {
  return amount * (INFLATION_INDICES[String(spendYear)] || 0.85);
}

export function calculateTier1(input: FranchiseInput): Tier1Result {
  const energy = input.energyKWh || 0;
  const gridEF = input.efOverrides?.["GRID_EF"] ?? (input.gridEF || 0.4);
  const gas = input.gasKWh || 0;
  const gasEF = input.efOverrides?.["FUEL_COMBUSTION"] ?? (input.gasEF || 0.2);
  const fleetFuel = input.fleetFuelLitres || 0;
  const fleetEF = input.efOverrides?.["FUEL_COMBUSTION"] ?? (input.fleetFuelEF || 2.68);
  const refrigerant = input.refrigerantKg || 0;
  const gwp = input.efOverrides?.["GWP"] ?? (input.gwp || 0);
  const reported = input.reportedScope3 || 0;

  const energyEmissions = energy * gridEF;
  const gasEmissions = gas * gasEF;
  const fleetEmissions = fleetFuel * fleetEF;
  const refrigerantEmissions = refrigerant * gwp;

  const metered = energyEmissions + gasEmissions + fleetEmissions + refrigerantEmissions;

  const metadata: any = {
    energyKWh: energy,
    gridEF,
    energyEmissions,
    gasKWh: gas,
    gasEF,
    gasEmissions,
    fleetFuelLitres: fleetFuel,
    fleetFuelEF: fleetEF,
    fleetEmissions,
    refrigerantKg: refrigerant,
    gwp,
    refrigerantEmissions,
    reportedScope3: reported,
    evidenceUrl: input.evidenceUrl || "",
    meteredEmissionsKg: metered,
  };

  return {
    meteredEmissions: metered / 1000,
    refrigerantEmissions,
    reportedScope3Added: reported,
    metadata,
  };
}

export async function calculateTier2(input: FranchiseInput): Promise<Tier2Result> {
  const fType: FranchiseType = input.franchiseType || "OTHER";
  const floorArea = input.floorAreaSqm || 0;
  const vehicleCount = input.deliveryVehicleCount || 0;

  const [intensityFactor, vanEmissions, qsrCharge, qsrLeakRate, qsrGwp] = await Promise.all([
    efService.getFactor({ category: "INTENSITY", subcategory: fType, region: "GLOBAL", gas: "CO2e" }),
    efService.getFactor({ category: "INTENSITY", subcategory: "COMMERCIAL_VAN_EMISSIONS", region: "GLOBAL", gas: "CO2e" }),
    efService.getFactor({ category: "INTENSITY", subcategory: "QSR_REFRIGERANT_CHARGE", region: "GLOBAL", gas: "ALL" }),
    efService.getFactor({ category: "INTENSITY", subcategory: "QSR_ANNUAL_LEAK_RATE", region: "GLOBAL", gas: "ALL" }),
    efService.getFactor({ category: "INTENSITY", subcategory: "QSR_DEFAULT_GWP", region: "GLOBAL", gas: "ALL" }),
  ]);

  const intensity = input.efOverrides?.["INTENSITY"] ?? (intensityFactor?.value ?? INDUSTRY_INTENSITY[fType]);
  const vanEf = input.efOverrides?.["VEHICLE_EF"] ?? (vanEmissions?.value ?? AVG_COMMERCIAL_VAN_EMISSIONS);
  const chargePerSqm = qsrCharge?.value ?? QSR_REFRIGERANT_CHARGE_PER_SQM;
  const leakRate = qsrLeakRate?.value ?? QSR_ANNUAL_LEAK_RATE;
  const defaultGwp = qsrGwp?.value ?? QSR_DEFAULT_GWP;

  const facilityEmissions = floorArea * intensity;
  const fleetEmissions = vehicleCount * vanEf;

  let fugitiveEmissions = 0;
  if (fType === "FOOD_SERVICE_QSR") {
    fugitiveEmissions = floorArea * chargePerSqm * leakRate * defaultGwp;
  }

  const metadata: any = {
    franchiseType: fType,
    floorAreaSqm: floorArea,
    deliveryVehicleCount: vehicleCount,
    franchisePostcode: input.franchisePostcode || "",
    industryIntensityFactor: intensity,
    facilityEmissions,
    fleetEmissions,
    fugitiveEmissions,
    fugitiveEmissionsKg: fugitiveEmissions,
    qsrRefrigerantChargePerSqm: fType === "FOOD_SERVICE_QSR" ? chargePerSqm : undefined,
    qsrLeakRate: fType === "FOOD_SERVICE_QSR" ? leakRate : undefined,
    qsrGWP: fType === "FOOD_SERVICE_QSR" ? defaultGwp : undefined,
    efSource: intensityFactor?.source ?? vanEmissions?.source ?? "hardcoded_fallback",
  };

  return {
    facilityEmissions,
    fleetEmissions,
    fugitiveEmissions: fugitiveEmissions / 1000,
    industryIntensityFactor: intensity,
    metadata,
  };
}

export async function calculateTier3(input: FranchiseInput): Promise<Tier3Result> {
  const revenue = input.grossRevenue || 0;
  const spendYear = input.spendYear || 2026;
  const sector: FranchiseSector = input.sector || "OTHER";

  const deflatedRevenue = deflateToBaseYear(revenue, spendYear);

  const factor = await efService.getFactor({ category: "EEIO", subcategory: sector, region: "GLOBAL", gas: "CO2e" });
  const eeio = input.efOverrides?.["EEIO"] ?? (factor?.value ?? SECTOR_EEIO[sector]);

  const metadata: any = {
    grossRevenue: revenue,
    currency: input.currency || "USD",
    spendYear,
    deflatedRevenue,
    sector,
    eeioFactor: eeio,
    highUncertainty: true,
    efSource: factor?.source ?? "hardcoded_fallback",
  };

  return {
    deflatedRevenue,
    eeioFactor: eeio,
    highUncertainty: true,
    metadata,
  };
}

export async function calculateFranchise(input: FranchiseInput): Promise<FranchiseResult> {
  const routing = routeFranchise(input.operator);
  const dest = routing.destination;
  const pr = prorationMultiplier(input.monthsActive);

  let scope3CO2e = 0;
  let scope1_2CO2e = 0;
  let tier1Result: Tier1Result | undefined;
  let tier2Result: Tier2Result | undefined;
  let tier3Result: Tier3Result | undefined;
  const metadata: any = {
    operator: input.operator,
    routingDestination: dest,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
  };

  if (input.tier === "TIER_1") {
    tier1Result = calculateTier1(input);
    const total = tier1Result.meteredEmissions + tier1Result.reportedScope3Added;
    if (dest === "SCOPE_1_2") {
      scope1_2CO2e = total;
    } else {
      scope3CO2e = total;
    }
    metadata.tier1 = tier1Result.metadata;
  }

  if (input.tier === "TIER_2") {
    tier2Result = await calculateTier2(input);
    const total = (tier2Result.facilityEmissions + tier2Result.fleetEmissions + tier2Result.fugitiveEmissions) * pr;
    if (dest === "SCOPE_1_2") {
      scope1_2CO2e = total;
    } else {
      scope3CO2e = total;
    }
    metadata.tier2 = tier2Result.metadata;
  }

  if (input.tier === "TIER_3") {
    tier3Result = await calculateTier3(input);
    const total = tier3Result.deflatedRevenue * tier3Result.eeioFactor * pr;
    if (dest === "SCOPE_1_2") {
      scope1_2CO2e = total;
    } else {
      scope3CO2e = total;
    }
    metadata.tier3 = tier3Result.metadata;
  }

  return {
    routingDestination: dest,
    tier: input.tier,
    scope3CO2e,
    scope1_2CO2e,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
    tier1Result,
    tier2Result,
    tier3Result,
    metadata,
  };
}
