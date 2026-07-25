/**
 * Shared types for the Emission Factor Management System.
 * Used by parsers, seed scripts, and the runtime EF service.
 */

// ── Source Identifiers ──────────────────────────────────────
export type EFSource =
  | "NGA_2025"
  | "DEFRA_2025"
  | "EPA_WARM_V16"
  | "USEEIO_V25"
  | "GOOGLE_TIM_3"
  | "IPCC_AR5"
  | "IPCC_AR6"
  | "ELECTRICITY_MAPS"
  | "CUSTOM";

// ── Category Classification ─────────────────────────────────
export type EFCategory =
  | "GRID_EF"
  | "FUEL_COMBUSTION"
  | "FUEL_WTT"
  | "VEHICLE_DISTANCE"
  | "CABIN_CLASS"
  | "TREATMENT"
  | "WASTE_MATERIAL"
  | "WASTEWATER"
  | "GWP"
  | "INTENSITY"
  | "EEIO"
  | "REFRIGERANT_GWP"
  | "EQUIPMENT_LEAK_RATE"
  | "HOTEL_STAY"
  | "WATER"
  | "MATERIAL"
  | "TRANSPORT_MODE"
  | "BUILDING_INTENSITY"
  | "POSTCODE_GRID"
  | "NATIONAL_AVERAGE"
  | "TD_LOSSES"
  | "FUEL_PROPERTY"
  | "UNIT_CONVERSION"
  | "INDUSTRIAL_PROCESS"
  | "BIOLOGICAL_TREATMENT";

// ── Scope Classification ────────────────────────────────────
export type EFScope = "SCOPE_1" | "SCOPE_2" | "SCOPE_3" | "CROSS_SCOPE";

// ── Activity Type Granularity ────────────────────────────────
export type EFActivityType =
  | "GRID_ELECTRICITY"
  | "STATIONARY_COMBUSTION"
  | "MOBILE_COMBUSTION"
  | "REFRIGERANT_LEAKAGE"
  | "INDUSTRIAL_PROCESS"
  | "WASTE_DISPOSAL"
  | "WASTEWATER"
  | "SUPPLY_CHAIN"
  | "BUSINESS_TRAVEL"
  | "EMPLOYEE_COMMUTING"
  | "ASSET_USE"
  | "END_OF_LIFE"
  | "UPSTREAMTransport"
  | "DOWNSTREAM_TRANSPORT"
  | "MATERIAL_PRODUCTION"
  | "CONSTRUCTION"
  | "OTHER";

// ── Core Emission Factor Document ────────────────────────────
export type EmissionFactor = {
  source: EFSource;
  version: string;
  category: EFCategory;
  subcategory: string;
  region: string;
  gas: string;
  value: number;
  unit: string;
  description: string;
  isDefault: boolean;
  isActive: boolean;
  scope?: EFScope;
  activityType?: EFActivityType;
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  metadata: {
    publishedYear?: number;
    accessedDate?: string;
    citation?: string;
    url?: string;
    sheetName?: string;
    tableNumber?: string;
    notes?: string;
  };
};

// ── Parser Result ────────────────────────────────────────────
export type ParserResult = {
  source: EFSource;
  version: string;
  factorCount: number;
  factors: EmissionFactor[];
  warnings: string[];
};

// ── Service Query Parameters ─────────────────────────────────
export type EFQueryParams = {
  category: EFCategory;
  subcategory?: string;
  region?: string;
  source?: EFSource;
  version?: string;
  isActive?: boolean;
  gas?: string;
};

// ── Service Response ─────────────────────────────────────────
export type EFQueryResponse = {
  factors: EmissionFactor[];
  total: number;
  source: string;
  cachedAt?: Date;
};
