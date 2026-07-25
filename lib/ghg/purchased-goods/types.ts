export type ItemType = "PHYSICAL_GOOD" | "SERVICE_DIGITAL";
export type Tier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4";
export type Incoterm = "DDP" | "EXW" | "FOB" | "OTHER" | "";
export type AllocationDriver = "WEIGHT" | "PRODUCTION_TIME" | "DIRECT_MACHINE_ENERGY" | "REVENUE" | "";
export type Tier3Method = "PRODUCT_EF" | "BOM_LEVEL";
export type TransportMode = "ROAD" | "SEA" | "AIR" | "";

export interface BomItem {
  materialName: string;
  materialWeightKg: number;
  materialEmissionFactor: number;
  proxyGenerated?: boolean;
}

export interface PurchasedGoodsInput {
  itemType: ItemType;
  tier: Tier;
  quantityPurchased: number;
  quantityUnit: string;
  supplierEmissionFactor: number;
  useProxyBom: boolean;
  proxyBom: string;
  bomItems: BomItem[];
  allocationDriver: AllocationDriver;
  tier3Method: Tier3Method;
  industryEmissionFactor: number;
  genericProcessingFactor: number;
  totalSpendAmount: number;
  inflationAdjustmentRate: number;
  eeioEmissionFactor: number;
  orderSpecificMetric: number;
  factoryTotalMetric: number;
  supplierTotalEnergyEmissions: number;
  orderMachineHours: number;
  machineKwRating: number;
  localGridEmissionFactor: number;
  itemCategory: string;
  efOverrides?: Record<string, number>;
}

export interface EfSummaryItem {
  key: string;
  label: string;
  value: number;
  unit: string;
  source: "user" | "product_lookup" | "proxy_bom" | "overridden" | "ef_library";
}

export interface PurchasedGoodsResult {
  emissionsKgCO2e: number;
  finalBomItems: BomItem[];
  hardBlock: string | null;
  tierBreakdown?: Record<string, number>;
  normalized: NormalizedUnits;
  efSummary: EfSummaryItem[];
}

export interface NormalizedUnits {
  normalizedQuantityKg: number | null;
  normalizedVolumeM3: number | null;
  normalizedDistanceKm: number | null;
  normalizedEnergyKwh: number | null;
}
