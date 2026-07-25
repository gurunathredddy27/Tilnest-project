import { efService } from "@/lib/ghg/ef-service";

export type ControlMethod = "OPERATIONAL_CONTROL" | "FINANCIAL_CONTROL";
export type AssetDirection = "UPSTREAM" | "DOWNSTREAM";
export type LeaseType = "CAPITAL_FINANCE" | "OPERATING";
export type AssetCategory = "REAL_ESTATE" | "VEHICLES_EQUIPMENT";
export type Tier = "TIER_1" | "TIER_2" | "TIER_3";
export type SubMeterScope = "TENANT_ONLY" | "FULL_BUILDING";
export type BuildingType = "OFFICE" | "WAREHOUSE" | "INDUSTRIAL" | "RETAIL" | "OTHER";
export type EquipmentCategory = "IT_EQUIPMENT" | "HEAVY_MACHINERY" | "FLEET_VEHICLES" | "SERVERS" | "OTHER";
export type RoutingDestination = "SCOPE_1_2" | "SCOPE_3_CAT_8" | "SCOPE_3_CAT_13";

export type LeaseInput = {
  controlMethod: ControlMethod;
  assetDirection: AssetDirection;
  leaseType?: LeaseType;
  hasOperationalControl?: boolean;
  monthsActive: number;
  assetCategory: AssetCategory;
  tier: Tier;
  efOverrides?: Record<string, number>;
  // Real Estate
  realEstate?: RealEstateInput;
  // Vehicles & Equipment
  vehiclesEquipment?: VehiclesEquipmentInput;
};

export type RealEstateInput = {
  // Tier 1
  energyKWh?: number;
  gridEF?: number;
  refrigerantKg?: number;
  gwp?: number;
  subMeterScope?: SubMeterScope;
  // Tier 2 sub-metering requires these when subMeterScope === TENANT_ONLY
  leasedAreaSqm?: number;
  totalBuildingAreaSqm?: number;
  buildingType?: BuildingType;
  // Tier 2
  facilityPostcode?: string;
  // Tier 3
  annualLeaseCost?: number;
  currency?: string;
  taxIncluded?: boolean;
  spendYear?: number;
};

export type VehiclesEquipmentInput = {
  // Tier 1
  fuelVolume?: number;
  fuelType?: string;
  kWh?: number;
  // Tier 2
  annualOperatingHours?: number;
  powerSizeKW?: number;
  equipmentCategory?: EquipmentCategory;
  // Tier 3
  annualLeaseCost?: number;
  currency?: string;
  taxIncluded?: boolean;
  spendYear?: number;
  category?: EquipmentCategory;
};

export type LeaseResult = {
  routingDestination: RoutingDestination;
  assetCategory: AssetCategory;
  tier: Tier;
  scope3CO2e: number;
  scope1_2CO2e: number;
  monthsActive: number;
  prorationMultiplier: number;
  realEstateResult?: RealEstateResult;
  vehiclesEquipmentResult?: VehiclesEquipmentResult;
  metadata: any;
};

export type RealEstateResult = {
  scope3CO2e: number;
  scope1_2CO2e: number;
  meteredEmissions?: number;
  baseAllocationAdded?: number;
  tenantEmissions?: number;
  baseAllocation?: number;
  prorationMultiplier: number;
  subMeterScope?: SubMeterScope;
  metadata: any;
};

export type VehiclesEquipmentResult = {
  scope3CO2e: number;
  scope1_2CO2e: number;
  estimatedEnergyKWh?: number;
  prorationMultiplier: number;
  metadata: any;
};

// ════════════════════════════════════════════════════
//  CONSTANTS (hardcoded fallbacks)
// ════════════════════════════════════════════════════

const BUILDING_INTENSITY: Record<BuildingType, { tenant: number; base: number }> = {
  OFFICE:     { tenant: 0.045, base: 0.015 },
  WAREHOUSE:  { tenant: 0.025, base: 0.008 },
  INDUSTRIAL: { tenant: 0.035, base: 0.010 },
  RETAIL:     { tenant: 0.040, base: 0.012 },
  OTHER:      { tenant: 0.030, base: 0.010 },
};

const EQUIPMENT_LOAD_FACTOR: Record<EquipmentCategory, number> = {
  IT_EQUIPMENT:     0.5,
  HEAVY_MACHINERY:  0.7,
  FLEET_VEHICLES:   0.6,
  SERVERS:          0.8,
  OTHER:            0.5,
};

const FUEL_EF: Record<string, { combustion: number; wtt: number }> = {
  DIESEL:      { combustion: 2.68, wtt: 0.48 },
  PETROL:      { combustion: 2.31, wtt: 0.42 },
  ELECTRICITY: { combustion: 0.00, wtt: 0.15 },
  NATURAL_GAS: { combustion: 2.02, wtt: 0.37 },
};

const EEIO_REAL_ESTATE = 0.00035;

const EEIO_EQUIPMENT: Record<EquipmentCategory, number> = {
  IT_EQUIPMENT:     0.00025,
  HEAVY_MACHINERY:  0.00045,
  FLEET_VEHICLES:   0.00030,
  SERVERS:          0.00020,
  OTHER:            0.00030,
};

const INFLATION_INDICES: Record<string, number> = {
  "2026": 0.85, "2025": 0.88, "2024": 0.92, "2023": 0.96,
  "2022": 1.00, "2021": 1.04, "2020": 1.07,
};

const POSTCODE_REGION: Record<string, { region: string; multiplier: number }> = {
  EC: { region: "London", multiplier: 1.12 },
  WC: { region: "London", multiplier: 1.12 },
  SW: { region: "London", multiplier: 1.10 },
  SE: { region: "London", multiplier: 1.10 },
  W:  { region: "London", multiplier: 1.10 },
  N:  { region: "London", multiplier: 1.08 },
  NW: { region: "London", multiplier: 1.08 },
  E:  { region: "London", multiplier: 1.08 },
  G:  { region: "Scotland", multiplier: 0.85 },
  EH: { region: "Scotland", multiplier: 0.85 },
  DD: { region: "Scotland", multiplier: 0.85 },
  AB: { region: "Scotland", multiplier: 0.85 },
  KY: { region: "Scotland", multiplier: 0.85 },
  PA: { region: "Scotland", multiplier: 0.85 },
  FK: { region: "Scotland", multiplier: 0.85 },
  NE: { region: "North East", multiplier: 0.95 },
  SR: { region: "North East", multiplier: 0.95 },
  DH: { region: "North East", multiplier: 0.95 },
  DL: { region: "North East", multiplier: 0.95 },
  TS: { region: "North East", multiplier: 0.95 },
  YO: { region: "Yorkshire", multiplier: 0.97 },
  LS: { region: "Yorkshire", multiplier: 0.97 },
  BD: { region: "Yorkshire", multiplier: 0.97 },
  HU: { region: "Yorkshire", multiplier: 0.97 },
  M:  { region: "Manchester", multiplier: 1.00 },
  B:  { region: "Midlands", multiplier: 1.00 },
  LE: { region: "Midlands", multiplier: 1.00 },
  NG: { region: "Midlands", multiplier: 1.00 },
  OX: { region: "South East", multiplier: 1.02 },
  NY: { region: "New York", multiplier: 1.15 },
  CA: { region: "California", multiplier: 0.82 },
  TX: { region: "Texas", multiplier: 1.25 },
  FL: { region: "Florida", multiplier: 1.18 },
  IL: { region: "Illinois", multiplier: 1.08 },
};

async function getPostcodeRegion(postcode: string, efOverrides?: Record<string, number>): Promise<{ region: string; multiplier: number }> {
  if (!postcode) return { region: "General", multiplier: 1.0 };
  const upper = postcode.trim().toUpperCase();
  const prefix2 = upper.match(/^[A-Z]{2}/)?.[0];
  const prefix1 = upper.match(/^[A-Z]/)?.[0];
  const subcategory = prefix2 || prefix1 || "";

  if (subcategory) {
    if (efOverrides?.[`POSTCODE_GRID:${subcategory}`] !== undefined) {
      const entry = POSTCODE_REGION[subcategory];
      return { region: entry?.region ?? subcategory, multiplier: efOverrides[`POSTCODE_GRID:${subcategory}`] };
    }
    const factor = await efService.getFactor({ category: "POSTCODE_GRID", subcategory, region: "GLOBAL", gas: "CO2e" });
    if (factor) {
      const entry = POSTCODE_REGION[subcategory];
      return { region: entry?.region ?? subcategory, multiplier: factor.value };
    }
  }

  if (prefix2 && POSTCODE_REGION[prefix2]) return POSTCODE_REGION[prefix2];
  if (prefix1 && POSTCODE_REGION[prefix1]) return POSTCODE_REGION[prefix1];
  return { region: "General", multiplier: 1.0 };
}

async function getBuildingIntensity(bType: BuildingType, efOverrides?: Record<string, number>): Promise<{ tenant: number; base: number }> {
  const tenantKey = `BUILDING_INTENSITY:${bType}_TENANT`;
  const baseKey = `BUILDING_INTENSITY:${bType}_BASE`;
  if (efOverrides?.[tenantKey] !== undefined || efOverrides?.[baseKey] !== undefined) {
    return {
      tenant: efOverrides?.[tenantKey] ?? BUILDING_INTENSITY[bType].tenant,
      base: efOverrides?.[baseKey] ?? BUILDING_INTENSITY[bType].base,
    };
  }
  const [tenantFactor, baseFactor] = await Promise.all([
    efService.getFactor({ category: "BUILDING_INTENSITY", subcategory: `${bType}_TENANT`, region: "GLOBAL", gas: "CO2e" }),
    efService.getFactor({ category: "BUILDING_INTENSITY", subcategory: `${bType}_BASE`, region: "GLOBAL", gas: "CO2e" }),
  ]);
  return {
    tenant: tenantFactor?.value ?? BUILDING_INTENSITY[bType].tenant,
    base: baseFactor?.value ?? BUILDING_INTENSITY[bType].base,
  };
}

async function getFuelEF(fuelType: string, efOverrides?: Record<string, number>): Promise<{ combustion: number; wtt: number }> {
  const combustionKey = `FUEL_COMBUSTION:${fuelType}`;
  const wttKey = `FUEL_WTT:${fuelType}`;
  if (efOverrides?.[combustionKey] !== undefined || efOverrides?.[wttKey] !== undefined) {
    const fallback = FUEL_EF[fuelType] || FUEL_EF.DIESEL;
    return {
      combustion: efOverrides?.[combustionKey] ?? fallback.combustion,
      wtt: efOverrides?.[wttKey] ?? fallback.wtt,
    };
  }
  const [combustionFactor, wttFactor] = await Promise.all([
    efService.getFactor({ category: "FUEL_COMBUSTION", subcategory: fuelType, region: "GLOBAL", gas: "CO2e" }),
    efService.getFactor({ category: "FUEL_WTT", subcategory: fuelType, region: "GLOBAL", gas: "CO2e" }),
  ]);
  const fallback = FUEL_EF[fuelType] || FUEL_EF.DIESEL;
  return {
    combustion: combustionFactor?.value ?? fallback.combustion,
    wtt: wttFactor?.value ?? fallback.wtt,
  };
}

// ════════════════════════════════════════════════════
//  PHASE 1 — BOUNDARY ROUTING ENGINE
// ════════════════════════════════════════════════════

export function routeLeasedAsset(
  controlMethod: ControlMethod,
  assetDirection: AssetDirection,
  hasOperationalControl?: boolean,
  leaseType?: LeaseType,
): { destination: RoutingDestination } {
  if (controlMethod === "OPERATIONAL_CONTROL") {
    if (hasOperationalControl) {
      return { destination: "SCOPE_1_2" };
    }
    return {
      destination: assetDirection === "UPSTREAM" ? "SCOPE_3_CAT_8" : "SCOPE_3_CAT_13",
    };
  }

  // FINANCIAL_CONTROL
  if (leaseType === "CAPITAL_FINANCE") {
    return { destination: "SCOPE_1_2" };
  }
  return {
    destination: assetDirection === "UPSTREAM" ? "SCOPE_3_CAT_8" : "SCOPE_3_CAT_13",
  };
}

// ════════════════════════════════════════════════════
//  PHASE 2 — GLOBAL PRORATION
// ════════════════════════════════════════════════════

function prorationMultiplier(monthsActive: number): number {
  return Math.max(0, Math.min(12, monthsActive)) / 12;
}

function extractBaseCost(spend: number | undefined, taxIncluded: boolean | undefined): number {
  if (!spend) return 0;
  return taxIncluded ? spend / 1.1 : spend;
}

function deflateToBaseYear(amount: number, spendYear: number): number {
  return amount * (INFLATION_INDICES[String(spendYear)] || 0.85);
}

// ════════════════════════════════════════════════════
//  PHASE 3 — REAL ESTATE MATH
// ════════════════════════════════════════════════════

export async function calculateRealEstate(
  input: RealEstateInput,
  tier: Tier,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<RealEstateResult> {
  const pr = prorationMultiplier(monthsActive);
  let scope3CO2e = 0;
  let scope1_2CO2e = 0;
  let meteredEmissions: number | undefined;
  let baseAllocationAdded: number | undefined;
  let tenantEmissions: number | undefined;
  let baseAllocation: number | undefined;
  const metadata: any = { tier, monthsActive, prorationMultiplier: pr };

  if (tier === "TIER_1") {
    const energy = input.energyKWh || 0;
    const ef = efOverrides?.["GRID_EF"] ?? input.gridEF ?? 0.4;
    const refrigerant = input.refrigerantKg || 0;
    const gwp = input.gwp || 0;
    const energyEmissions = energy * ef;
    const refrigerantEmissions = refrigerant * gwp;
    meteredEmissions = (energyEmissions + refrigerantEmissions) / 1000;
    scope1_2CO2e = meteredEmissions;

    metadata.energyKWh = energy;
    metadata.gridEF = ef;
    metadata.energyEmissions = energyEmissions;
    metadata.refrigerantKg = refrigerant;
    metadata.gwp = gwp;
    metadata.refrigerantEmissions = refrigerantEmissions;
    metadata.subMeterScope = input.subMeterScope;

    if (input.subMeterScope === "TENANT_ONLY") {
      const bType: BuildingType = input.buildingType || "OFFICE";
      const leasedArea = input.leasedAreaSqm || 0;
      const [intensity, region] = await Promise.all([
        getBuildingIntensity(bType, efOverrides),
        getPostcodeRegion(input.facilityPostcode || "", efOverrides),
      ]);
      baseAllocationAdded = leasedArea * intensity.base * region.multiplier * pr;
      scope1_2CO2e += baseAllocationAdded;
      metadata.leasedAreaSqm = leasedArea;
      metadata.totalBuildingAreaSqm = input.totalBuildingAreaSqm || 0;
      metadata.buildingType = bType;
      metadata.region = region.region;
      metadata.regionalIntensityMultiplier = region.multiplier;
      metadata.baseIntensityFactor = intensity.base;
      metadata.baseAllocationAdded = baseAllocationAdded;
    }
  }

  if (tier === "TIER_2") {
    const bType: BuildingType = input.buildingType || "OFFICE";
    const leasedArea = input.leasedAreaSqm || 0;
    const [intensity, region] = await Promise.all([
      getBuildingIntensity(bType, efOverrides),
      getPostcodeRegion(input.facilityPostcode || "", efOverrides),
    ]);
    tenantEmissions = leasedArea * intensity.tenant;
    baseAllocation = leasedArea * intensity.base * region.multiplier;
    const total = (tenantEmissions + baseAllocation) * pr;
    scope3CO2e = total;

    metadata.buildingType = bType;
    metadata.leasedAreaSqm = leasedArea;
    metadata.totalBuildingAreaSqm = input.totalBuildingAreaSqm || 0;
    metadata.facilityPostcode = input.facilityPostcode;
    metadata.region = region.region;
    metadata.regionalIntensityMultiplier = region.multiplier;
    metadata.tenantIntensityFactor = intensity.tenant;
    metadata.baseIntensityFactor = intensity.base;
    metadata.tenantEmissions = tenantEmissions;
    metadata.baseAllocation = baseAllocation;
  }

  if (tier === "TIER_3") {
    const baseCost = extractBaseCost(input.annualLeaseCost, input.taxIncluded);
    const spendYear = input.spendYear || 2026;
    const deflatedCost = deflateToBaseYear(baseCost, spendYear);

    const factor = efOverrides?.["EEIO:REAL_ESTATE"] !== undefined
      ? { value: efOverrides["EEIO:REAL_ESTATE"], source: "ef_override" }
      : await efService.getFactor({ category: "EEIO", subcategory: "REAL_ESTATE", region: "GLOBAL", gas: "CO2e" });
    const eeioFactor = factor?.value ?? EEIO_REAL_ESTATE;

    scope3CO2e = deflatedCost * eeioFactor * pr;
    metadata.baseCost = baseCost;
    metadata.deflatedCost = deflatedCost;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.currency = input.currency;
    metadata.highUncertainty = true;
    metadata.efSource = factor?.source ?? "hardcoded_fallback";
  }

  return {
    scope3CO2e,
    scope1_2CO2e,
    meteredEmissions,
    baseAllocationAdded,
    tenantEmissions,
    baseAllocation,
    prorationMultiplier: pr,
    subMeterScope: input.subMeterScope,
    metadata,
  };
}

// ════════════════════════════════════════════════════
//  PHASE 4 — VEHICLES & EQUIPMENT MATH
// ════════════════════════════════════════════════════

export async function calculateVehiclesEquipment(
  input: VehiclesEquipmentInput,
  tier: Tier,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<VehiclesEquipmentResult> {
  const pr = prorationMultiplier(monthsActive);
  let scope3CO2e = 0;
  let scope1_2CO2e = 0;
  let estimatedEnergyKWh: number | undefined;
  const metadata: any = { tier, monthsActive, prorationMultiplier: pr };

  if (tier === "TIER_1") {
    const fuelVol = input.fuelVolume || 0;
    const kWh = input.kWh || 0;
    const fuelType = input.fuelType || "DIESEL";
    const fuel = await getFuelEF(fuelType, efOverrides);
    const electricity = await getFuelEF("ELECTRICITY", efOverrides);
    const fuelEmissions = fuelVol * (fuel.combustion + fuel.wtt);
    const electricEmissions = kWh * electricity.wtt;
    scope1_2CO2e = (fuelEmissions + electricEmissions) / 1000;
    metadata.fuelVolume = fuelVol;
    metadata.fuelType = fuelType;
    metadata.kWh = kWh;
    metadata.fuelEF = fuel.combustion + fuel.wtt;
    metadata.electricEF = electricity.wtt;
  }

  if (tier === "TIER_2") {
    const hours = input.annualOperatingHours || 0;
    const powerKW = input.powerSizeKW || 0;
    const cat: EquipmentCategory = input.equipmentCategory || "OTHER";
    const loadFactor = EQUIPMENT_LOAD_FACTOR[cat];
    estimatedEnergyKWh = hours * powerKW * loadFactor;
    const electricity = await getFuelEF("ELECTRICITY", efOverrides);
    scope3CO2e = (estimatedEnergyKWh * electricity.wtt * pr) / 1000;
    metadata.annualOperatingHours = hours;
    metadata.powerSizeKW = powerKW;
    metadata.equipmentCategory = cat;
    metadata.loadFactor = loadFactor;
    metadata.estimatedEnergyKWh = estimatedEnergyKWh;
  }

  if (tier === "TIER_3") {
    const baseCost = extractBaseCost(input.annualLeaseCost, input.taxIncluded);
    const spendYear = input.spendYear || 2026;
    const cat: EquipmentCategory = input.category || "OTHER";
    const deflatedCost = deflateToBaseYear(baseCost, spendYear);

    const factor = efOverrides?.[`EEIO:${cat}`] !== undefined
      ? { value: efOverrides[`EEIO:${cat}`], source: "ef_override" }
      : await efService.getFactor({ category: "EEIO", subcategory: cat, region: "GLOBAL", gas: "CO2e" });
    const eeioFactor = factor?.value ?? EEIO_EQUIPMENT[cat];

    scope3CO2e = deflatedCost * eeioFactor * pr;
    metadata.baseCost = baseCost;
    metadata.deflatedCost = deflatedCost;
    metadata.eeioFactor = eeioFactor;
    metadata.equipmentCategory = cat;
    metadata.spendYear = spendYear;
    metadata.currency = input.currency;
    metadata.highUncertainty = true;
    metadata.efSource = factor?.source ?? "hardcoded_fallback";
  }

  return {
    scope3CO2e,
    scope1_2CO2e,
    estimatedEnergyKWh,
    prorationMultiplier: pr,
    metadata,
  };
}

// ════════════════════════════════════════════════════
//  MAIN ORCHESTRATOR
// ════════════════════════════════════════════════════

export async function calculateLeasedAsset(input: LeaseInput): Promise<LeaseResult> {
  const routing = routeLeasedAsset(
    input.controlMethod,
    input.assetDirection,
    input.hasOperationalControl,
    input.leaseType,
  );

  const dest = routing.destination;
  const pr = prorationMultiplier(input.monthsActive);
  const metadata: any = {
    controlMethod: input.controlMethod,
    assetDirection: input.assetDirection,
    routingDestination: dest,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
  };

  let scope3CO2e = 0;
  let scope1_2CO2e = 0;
  let realEstateResult: RealEstateResult | undefined;
  let vehiclesEquipmentResult: VehiclesEquipmentResult | undefined;

  if (input.assetCategory === "REAL_ESTATE" && input.realEstate) {
    realEstateResult = await calculateRealEstate(input.realEstate, input.tier, input.monthsActive, input.efOverrides);
    const reTotal = (realEstateResult.scope3CO2e || 0) + (realEstateResult.scope1_2CO2e || 0);
    if (dest === "SCOPE_1_2") {
      scope1_2CO2e = reTotal;
    } else {
      scope3CO2e = reTotal;
    }
    metadata.realEstate = realEstateResult.metadata;
  }

  if (input.assetCategory === "VEHICLES_EQUIPMENT" && input.vehiclesEquipment) {
    vehiclesEquipmentResult = await calculateVehiclesEquipment(input.vehiclesEquipment, input.tier, input.monthsActive, input.efOverrides);
    const veTotal = (vehiclesEquipmentResult.scope3CO2e || 0) + (vehiclesEquipmentResult.scope1_2CO2e || 0);
    if (dest === "SCOPE_1_2") {
      scope1_2CO2e = veTotal;
    } else {
      scope3CO2e = veTotal;
    }
    metadata.vehiclesEquipment = vehiclesEquipmentResult.metadata;
  }

  return {
    routingDestination: dest,
    assetCategory: input.assetCategory,
    tier: input.tier,
    scope3CO2e,
    scope1_2CO2e,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
    realEstateResult,
    vehiclesEquipmentResult,
    metadata,
  };
}
