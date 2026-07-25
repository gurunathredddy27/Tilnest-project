// ─── Types ──────────────────────────────────────────
import { efService } from "./ef-service";
import { buildEfMetadata, type EfMetadata } from "./ef-metadata";

export type GoodsDirection = "INBOUND" | "OUTBOUND";
export type WhoPaid = "WE_PAID" | "SUPPLIER_PAID" | "CUSTOMER_PAID";
export type RoutingCategory = "CAT_4" | "CAT_9";
export type ModuleType = "FREIGHT" | "WAREHOUSING";
export type TransportMode = "ROAD" | "RAIL" | "SEA" | "AIR";
export type Tier = "TIER_1" | "TIER_2" | "TIER_3";
export type StorageType = "AMBIENT" | "CHILLED" | "FROZEN";

export type TransitLeg = {
  originCode: string;
  destCode: string;
  transportMode: TransportMode;
  vehicleClass: string;
};

export type FreightInput = {
  tier: Tier;
  shipmentId?: string;
  date?: string;
  providerName?: string;
  fuelVolume?: number;
  fuelType?: string;
  evidenceUrl?: string;
  legs: TransitLeg[];
  totalWeightTonnes: number;
  coldChain: boolean;
  freightSpend?: number;
  currency?: string;
  taxIncluded?: boolean;
  spendYear?: number;
};

export type FreightResult = {
  scope3CO2e: number;
  assessedTonneKm: number;
  routingCategory: RoutingCategory;
  tier: Tier;
  coldChain: boolean;
  metadata: any;
  efMetadata?: EfMetadata[];
};

export type WarehousingInput = {
  tier: Tier;
  facilityName?: string;
  reportingPeriod?: string;
  allocatedCO2e?: number;
  evidenceUrl?: string;
  facilityLocation?: string;
  storageType?: StorageType;
  areaRentedSqm?: number;
  palletCount?: number;
  durationDays?: number;
  warehousingSpend?: number;
  currency?: string;
  taxIncluded?: boolean;
  spendYear?: number;
};

export type WarehousingResult = {
  scope3CO2e: number;
  estimatedAreaSqm: number;
  storageType?: StorageType;
  routingCategory: RoutingCategory;
  tier: Tier;
  metadata: any;
  efMetadata?: EfMetadata[];
};

export type TransportModuleInput = {
  moduleType: ModuleType;
  goodsDirection: GoodsDirection;
  whoPaid: WhoPaid;
  label: string;
  financialYear: string;
  freight?: FreightInput;
  warehousing?: WarehousingInput;
  efOverrides?: Record<string, number>;
  efMetadata?: EfMetadata;
};

export type TransportModuleResult = {
  moduleType: ModuleType;
  routingCategory: RoutingCategory;
  tier: Tier;
  scope3CO2e: number;
  freightResult?: FreightResult;
  warehousingResult?: WarehousingResult;
  efMetadata?: EfMetadata;
  blocked?: boolean;
  blockMessage?: string;
};

// ════════════════════════════════════════════════════
//  CONSTANTS
// ════════════════════════════════════════════════════

const ROUTING_MULTIPLIERS: Record<TransportMode, number> = {
  ROAD: 1.20,
  RAIL: 1.05,
  SEA: 1.15,
  AIR: 1.00,
};

// GLEC WTW factors keyed by transport mode + vehicle class
const GLEC_FACTORS: Record<string, number> = {
  "ROAD_Light Van": 0.15,
  "ROAD_Medium Van": 0.18,
  "ROAD_Rigid HGV": 0.10,
  "ROAD_Articulated HGV": 0.08,
  "ROAD_Refrigerated HGV": 0.14,
  "ROAD_Other": 0.12,
  "RAIL_Freight Train": 0.028,
  "RAIL_Intermodal Rail": 0.025,
  "RAIL_Other": 0.028,
  "SEA_Container Ship": 0.013,
  "SEA_Bulk Carrier": 0.011,
  "SEA_Tanker": 0.015,
  "SEA_Ro-Ro": 0.017,
  "SEA_Other": 0.013,
  "AIR_Cargo Aircraft": 0.58,
  "AIR_Express Freighter": 0.62,
  "AIR_Other": 0.58,
};

const COLD_CHAIN_MULTIPLIER = 1.25;

const STORAGE_INTENSITY: Record<StorageType, number> = {
  AMBIENT: 0.003,
  CHILLED: 0.008,
  FROZEN: 0.015,
};

const FUEL_EF: Record<string, { combustion: number; wtt: number }> = {
  DIESEL:     { combustion: 2.68, wtt: 0.48 },
  PETROL:     { combustion: 2.31, wtt: 0.42 },
  JET_A:      { combustion: 3.15, wtt: 0.57 },
  LNG:        { combustion: 2.75, wtt: 0.50 },
  CNG:        { combustion: 2.50, wtt: 0.45 },
  MARINE_FUEL:{ combustion: 3.11, wtt: 0.56 },
  ELECTRICITY:{ combustion: 0.00, wtt: 0.15 },
};

const EEIO_FACTORS: Record<string, number> = {
  FREIGHT: 0.00040,
  WAREHOUSING: 0.00035,
};

const INFLATION_INDICES: Record<string, number> = {
  "2026": 0.85, "2025": 0.88, "2024": 0.92, "2023": 0.96,
  "2022": 1.00, "2021": 1.04, "2020": 1.07,
};

// ════════════════════════════════════════════════════
//  GREAT CIRCLE HELPERS
// ════════════════════════════════════════════════════

const COORDS: Record<string, { lat: number; lng: number }> = {
  LAX: { lat: 33.9416, lng: -118.4085 }, ORD: { lat: 41.9742, lng: -87.9073 },
  ATL: { lat: 33.6407, lng: -84.4277 }, MEM: { lat: 35.0425, lng: -89.9767 },
  MIA: { lat: 25.7933, lng: -80.2906 }, JFK: { lat: 40.6413, lng: -73.7781 },
  SFO: { lat: 37.6213, lng: -122.379 }, SEA: { lat: 47.4502, lng: -122.3088 },
  DFW: { lat: 32.8978, lng: -97.0212 }, YYZ: { lat: 43.6772, lng: -79.6306 },
  MEX: { lat: 19.4363, lng: -99.0721 }, GRU: { lat: -23.4356, lng: -46.4731 },
  LHR: { lat: 51.4700, lng: -0.4543 }, CDG: { lat: 49.0097, lng: 2.5479 },
  FRA: { lat: 50.0379, lng: 8.5622 }, AMS: { lat: 52.3105, lng: 4.7683 },
  MUC: { lat: 48.3538, lng: 11.7861 }, ZRH: { lat: 47.4582, lng: 8.5550 },
  MAD: { lat: 40.4983, lng: -3.5676 }, BCN: { lat: 41.3030, lng: 2.0750 },
  FCO: { lat: 41.8003, lng: 12.2389 }, CPH: { lat: 55.6180, lng: 12.6508 },
  ARN: { lat: 59.6519, lng: 17.9186 }, HEL: { lat: 60.3172, lng: 24.9633 },
  OSL: { lat: 60.1939, lng: 11.1004 }, IST: { lat: 41.2608, lng: 28.7420 },
  LUX: { lat: 49.6266, lng: 6.2115 }, DUB: { lat: 53.4264, lng: -6.2499 },
  HKG: { lat: 22.3080, lng: 113.9185 }, NRT: { lat: 35.7647, lng: 140.3864 },
  SIN: { lat: 1.3644, lng: 103.9915 }, ICN: { lat: 37.4602, lng: 126.4407 },
  PVG: { lat: 31.1443, lng: 121.8083 }, PEK: { lat: 40.0799, lng: 116.6031 },
  TPE: { lat: 25.0777, lng: 121.2328 }, KUL: { lat: 2.7456, lng: 101.7072 },
  BKK: { lat: 13.6811, lng: 100.7471 }, DEL: { lat: 28.5562, lng: 77.1000 },
  BOM: { lat: 19.0896, lng: 72.8656 }, KIX: { lat: 34.4320, lng: 135.2304 },
  DXB: { lat: 25.2528, lng: 55.3644 }, DOH: { lat: 25.2731, lng: 51.6080 },
  AUH: { lat: 24.4330, lng: 54.6511 }, CAI: { lat: 30.1219, lng: 31.4056 },
  JNB: { lat: -26.1336, lng: 28.2420 }, CPT: { lat: -33.9715, lng: 18.6021 },
  SYD: { lat: -33.9399, lng: 151.1753 }, MEL: { lat: -37.6733, lng: 144.8430 },
  AKL: { lat: -37.0081, lng: 174.7911 },
  ROTTERDAM: { lat: 51.9229, lng: 4.4632 }, SHANGHAI_PORT: { lat: 31.2304, lng: 121.4737 },
  SINGAPORE_PORT: { lat: 1.2789, lng: 103.8367 }, NINGBO: { lat: 29.8683, lng: 121.5440 },
  SHENZHEN: { lat: 22.5431, lng: 114.0579 }, BUSAN: { lat: 35.1796, lng: 129.0756 },
  HAMBURG: { lat: 53.5511, lng: 9.9937 }, ANTWERP: { lat: 51.2211, lng: 4.3997 },
  SAVANNAH: { lat: 32.0835, lng: -81.0998 }, LONG_BEACH: { lat: 33.8057, lng: -118.2126 },
  VANCOUVER: { lat: 49.2827, lng: -123.1207 },
  CHICAGO_RAIL: { lat: 41.8781, lng: -87.6298 }, DUISBURG: { lat: 51.4344, lng: 6.7624 },
  CHENGDU: { lat: 30.5728, lng: 104.0668 }, WARSAW: { lat: 52.2297, lng: 21.0122 },
};

function deg2rad(deg: number): number { return deg * (Math.PI / 180); }

function greatCircleDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCoords(code: string): { lat: number; lng: number } | null {
  return COORDS[code.toUpperCase()] || null;
}

function glecFactor(mode: TransportMode, vehicleClass: string): number {
  return GLEC_FACTORS[`${mode}_${vehicleClass}`] || GLEC_FACTORS[`${mode}_Other`] || 0.12;
}

// ════════════════════════════════════════════════════
//  MASTER ROUTING ENGINE
// ════════════════════════════════════════════════════

export function routeCalculation(goodsDirection: GoodsDirection, whoPaid: WhoPaid): {
  category: RoutingCategory;
  blocked: boolean;
  blockMessage?: string;
} {
  if (goodsDirection === "INBOUND" && whoPaid === "SUPPLIER_PAID") {
    return {
      category: "CAT_4",
      blocked: true,
      blockMessage: "Please ensure this freight is captured in your Category 1 Purchased Goods footprint. It does not belong in the logistics module.",
    };
  }
  if (goodsDirection === "INBOUND" && whoPaid === "WE_PAID") {
    return { category: "CAT_4", blocked: false };
  }
  if (goodsDirection === "OUTBOUND" && whoPaid === "WE_PAID") {
    return { category: "CAT_4", blocked: false };
  }
  if (goodsDirection === "OUTBOUND" && whoPaid === "CUSTOMER_PAID") {
    return { category: "CAT_9", blocked: false };
  }
  return { category: "CAT_4", blocked: false };
}

// ════════════════════════════════════════════════════
//  TIER 3 HELPERS
// ════════════════════════════════════════════════════

function extractBaseCost(spend: number | undefined, taxIncluded: boolean | undefined): number {
  if (!spend) return 0;
  return taxIncluded ? spend / 1.1 : spend;
}

function deflateToBaseYear(amount: number, spendYear: number): number {
  return amount * (INFLATION_INDICES[String(spendYear)] || 0.85);
}

// ════════════════════════════════════════════════════
//  FREIGHT MATH ENGINE
// ════════════════════════════════════════════════════

export async function calculateFreight(input: FreightInput, routingCategory: RoutingCategory, efOverrides?: Record<string, number>): Promise<FreightResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let assessedTonneKm = 0;
  const metadata: any = { tier, routingCategory };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    const volume = input.fuelVolume || 0;
    const fuelSubcategory = (input.fuelType || "DIESEL").toUpperCase().replace(/\s+/g, "_");
    const fuelEmission = await efService.getFactor({ category: "FUEL_COMBUSTION", subcategory: fuelSubcategory, region: "GLOBAL" });
    const wttEmission = await efService.getFactor({ category: "FUEL_WTT", subcategory: fuelSubcategory, region: "GLOBAL" });
    const fuel = FUEL_EF[input.fuelType || "DIESEL"] || FUEL_EF.DIESEL;
    const combustionEF = efOverrides?.["FUEL_COMBUSTION"] ?? fuelEmission?.value ?? fuel.combustion;
    const wttEF = efOverrides?.["FUEL_WTT"] ?? wttEmission?.value ?? fuel.wtt;
    scope3CO2e = volume * (combustionEF + wttEF);
    metadata.shipmentId = input.shipmentId;
    metadata.date = input.date;
    metadata.providerName = input.providerName;
    metadata.fuelVolume = volume;
    metadata.fuelType = input.fuelType;
    metadata.combustionEF = combustionEF;
    metadata.wttEF = wttEF;
    metadata.evidenceUrl = input.evidenceUrl;

    if (fuelEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: fuelEmission.source, efDatasetVersion: fuelEmission.version,
        efYear: fuelEmission.metadata?.publishedYear ?? 2025,
        efCitation: fuelEmission.metadata?.citation ?? "",
        efValue: combustionEF, efUnit: fuelEmission.unit, efCategory: "FUEL_COMBUSTION",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  }

  if (tier === "TIER_2") {
    const legs = input.legs || [];
    const weight = input.totalWeightTonnes || 0;
    const coldChain = input.coldChain || false;
    let totalAssessedKm = 0;

    for (const leg of legs) {
      const origin = getCoords(leg.originCode);
      const dest = getCoords(leg.destCode);
      let legDistanceKm = 0;
      if (origin && dest) {
        legDistanceKm = greatCircleDistanceKm(origin.lat, origin.lng, dest.lat, dest.lng);
      }
      const multiplier = ROUTING_MULTIPLIERS[leg.transportMode] || 1.0;
      totalAssessedKm += legDistanceKm * multiplier;
    }

    assessedTonneKm = weight * totalAssessedKm;
    const primaryMode = legs[0]?.transportMode || "ROAD";
    const primaryVehicleClass = legs[0]?.vehicleClass || "Other";
    const glecSubcategory = `${primaryMode}_${primaryVehicleClass}`.replace(/\s+/g, "_");
    const glecEmission = await efService.getFactor({ category: "TRANSPORT_MODE", subcategory: glecSubcategory, region: "GLOBAL" });
    const wtWFactor = efOverrides?.["TRANSPORT_MODE"] ?? glecEmission?.value ?? glecFactor(primaryMode, primaryVehicleClass);
    const ccMultiplier = coldChain ? COLD_CHAIN_MULTIPLIER : 1.0;
    scope3CO2e = assessedTonneKm * wtWFactor * ccMultiplier;

    metadata.totalAssessedKm = totalAssessedKm;
    metadata.totalWeightTonnes = weight;
    metadata.legCount = legs.length;
    metadata.coldChain = coldChain;
    metadata.ccMultiplier = ccMultiplier;
    metadata.glecFactor = wtWFactor;

    if (glecEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: glecEmission.source, efDatasetVersion: glecEmission.version,
        efYear: glecEmission.metadata?.publishedYear ?? 2025,
        efCitation: glecEmission.metadata?.citation ?? "",
        efValue: wtWFactor, efUnit: glecEmission.unit, efCategory: "TRANSPORT_MODE",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  }

  if (tier === "TIER_3") {
    const baseCost = extractBaseCost(input.freightSpend, input.taxIncluded);
    const spendYear = input.spendYear || 2026;
    const deflatedCost = deflateToBaseYear(baseCost, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "FREIGHT_TIER3", region: "GLOBAL" });
    const eeioFactor = efOverrides?.["EEIO"] ?? eeioEmission?.value ?? EEIO_FACTORS.FREIGHT;
    scope3CO2e = deflatedCost * eeioFactor;
    metadata.baseCost = baseCost;
    metadata.deflatedCost = deflatedCost;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return {
    scope3CO2e, assessedTonneKm, routingCategory, tier,
    coldChain: input.coldChain || false, metadata, efMetadata: efMetadataList,
  };
}

// ════════════════════════════════════════════════════
//  WAREHOUSING MATH ENGINE
// ════════════════════════════════════════════════════

export async function calculateWarehousing(input: WarehousingInput, routingCategory: RoutingCategory, efOverrides?: Record<string, number>): Promise<WarehousingResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let estimatedAreaSqm = 0;
  const metadata: any = { tier, routingCategory };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    scope3CO2e = input.allocatedCO2e || 0;
    metadata.facilityName = input.facilityName;
    metadata.reportingPeriod = input.reportingPeriod;
    metadata.allocatedCO2e = input.allocatedCO2e;
    metadata.evidenceUrl = input.evidenceUrl;
    metadata.directEntry = true;
  }

  if (tier === "TIER_2") {
    metadata.palletConversionApplied = false;
    if (input.palletCount && input.palletCount > 0) {
      estimatedAreaSqm = input.palletCount * 1.44;
      metadata.palletConversionApplied = true;
      metadata.palletCount = input.palletCount;
    } else {
      estimatedAreaSqm = input.areaRentedSqm || 0;
    }
    const storageType = input.storageType || "AMBIENT";
    const intensity = STORAGE_INTENSITY[storageType];
    const duration = input.durationDays || 0;
    scope3CO2e = estimatedAreaSqm * duration * intensity;

    metadata.facilityLocation = input.facilityLocation;
    metadata.storageType = storageType;
    metadata.storageIntensity = intensity;
    metadata.durationDays = duration;
    metadata.areaRentedSqm = estimatedAreaSqm;
    metadata.originalInputSqm = input.areaRentedSqm;
  }

  if (tier === "TIER_3") {
    const baseCost = extractBaseCost(input.warehousingSpend, input.taxIncluded);
    const spendYear = input.spendYear || 2026;
    const deflatedCost = deflateToBaseYear(baseCost, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "WAREHOUSING_TIER3", region: "GLOBAL" });
    const eeioFactor = efOverrides?.["EEIO"] ?? eeioEmission?.value ?? EEIO_FACTORS.WAREHOUSING;
    scope3CO2e = deflatedCost * eeioFactor;
    metadata.baseCost = baseCost;
    metadata.deflatedCost = deflatedCost;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return {
    scope3CO2e, estimatedAreaSqm, storageType: input.storageType,
    routingCategory, tier, metadata, efMetadata: efMetadataList,
  };
}

// ════════════════════════════════════════════════════
//  MAIN ORCHESTRATOR
// ════════════════════════════════════════════════════

export async function calculateTransportModule(input: TransportModuleInput): Promise<TransportModuleResult> {
  const routing = routeCalculation(input.goodsDirection, input.whoPaid);

  if (routing.blocked) {
    return {
      moduleType: input.moduleType,
      routingCategory: "CAT_4",
      tier: "TIER_1",
      scope3CO2e: 0,
      blocked: true,
      blockMessage: routing.blockMessage,
    };
  }

  const cat = routing.category;
  let tier: Tier = "TIER_1";
  let scope3CO2e = 0;
  let freightResult: FreightResult | undefined;
  let warehousingResult: WarehousingResult | undefined;

  if (input.moduleType === "FREIGHT" && input.freight) {
    freightResult = await calculateFreight(input.freight, cat, input.efOverrides);
    tier = freightResult.tier;
    scope3CO2e = freightResult.scope3CO2e;
  }

  if (input.moduleType === "WAREHOUSING" && input.warehousing) {
    warehousingResult = await calculateWarehousing(input.warehousing, cat, input.efOverrides);
    tier = warehousingResult.tier;
    scope3CO2e = warehousingResult.scope3CO2e;
  }

  return {
    moduleType: input.moduleType,
    routingCategory: cat,
    tier,
    scope3CO2e,
    freightResult,
    warehousingResult,
    efMetadata: freightResult?.efMetadata?.[0] ?? warehousingResult?.efMetadata?.[0] ?? undefined,
  };
}
