/**
 * Consolidated hardcoded emission factor fallbacks.
 * Migrated from all GHG engine constants files.
 * Used by ef-service.ts when MongoDB is unavailable.
 *
 * Source attribution:
 * - energy/constants.ts → GRID_EF, WTT, TD
 * - mobileCombustionConstants.ts → FUEL_COMBUSTION, WTT
 * - mobileVehicleDistanceFactors.ts → VEHICLE_DISTANCE
 * - businessTravelEngine.ts → CABIN_CLASS
 * - transportEngine.ts → GLEC freight, STORAGE_INTENSITY
 * - wasteEngine.ts → TREATMENT, WASTE_MATERIAL, WASTEWATER
 * - refrigerantGwp.ts → GWP, EQUIPMENT_LEAK_RATE
 * - leasedAssetsEngine.ts → BUILDING_INTENSITY
 * - franchisesEngine.ts → INTENSITY (franchise)
 * - employee-commuting/constants.ts → COMMUTING_EF, POSTCODE_GRID
 * - process-emissions/constants.ts → GWP (AR5/AR6), INDUSTRIAL_PROCESS
 * - emissionFactors.ts → MATERIAL (product)
 * - purchased-goods/constants.ts → TRANSPORT_MODE
 */

import type { EFCategory, EmissionFactor, EFSource } from "./types";

type FallbackEntry = {
  subcategory: string;
  region: string;
  gas: string;
  value: number;
  unit: string;
  description: string;
};

const FALLBACK_SOURCE: EFSource = "CUSTOM";
const FALLBACK_VERSION = "hardcoded";
const FALLBACK_YEAR = 2025;

function toFactor(category: EFCategory, entry: FallbackEntry): EmissionFactor {
  return {
    source: FALLBACK_SOURCE,
    version: FALLBACK_VERSION,
    category,
    subcategory: entry.subcategory,
    region: entry.region,
    gas: entry.gas,
    value: entry.value,
    unit: entry.unit,
    description: entry.description,
    isDefault: true,
    isActive: true,
    metadata: {
      publishedYear: FALLBACK_YEAR,
      citation: "Hardcoded fallback from engine constants",
    },
  };
}

// ── GRID ELECTRICITY ──────────────────────────────────────────
const GRID_EF: FallbackEntry[] = [
  { subcategory: "PURCHASED_ELECTRICITY_LOCATION", region: "GLOBAL", gas: "CO2e", value: 0.82, unit: "tCO2e/unit", description: "Location-based grid electricity EF (generic)" },
  { subcategory: "PURCHASED_ELECTRICITY_MARKET", region: "GLOBAL", gas: "CO2e", value: 0.75, unit: "tCO2e/unit", description: "Market-based grid electricity EF (generic)" },
  { subcategory: "STATIONARY_FUEL", region: "GLOBAL", gas: "CO2e", value: 0.2, unit: "tCO2e/unit", description: "Stationary fuel EF (generic)" },
  { subcategory: "PURCHASED_HEAT_STEAM_COOLING", region: "GLOBAL", gas: "CO2e", value: 0.2, unit: "tCO2e/unit", description: "Purchased heat/steam/cooling EF (generic)" },
  { subcategory: "AU_NSW", region: "AU", gas: "CO2e", value: 0.66, unit: "kgCO2e/kWh", description: "New South Wales grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_VIC", region: "AU", gas: "CO2e", value: 0.85, unit: "kgCO2e/kWh", description: "Victoria grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_QLD", region: "AU", gas: "CO2e", value: 0.72, unit: "kgCO2e/kWh", description: "Queensland grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_SA", region: "AU", gas: "CO2e", value: 0.45, unit: "kgCO2e/kWh", description: "South Australia grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_WA", region: "AU", gas: "CO2e", value: 0.55, unit: "kgCO2e/kWh", description: "Western Australia grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_TAS", region: "AU", gas: "CO2e", value: 0.15, unit: "kgCO2e/kWh", description: "Tasmania grid (AusLCI/AEMO 2024)" },
  { subcategory: "AU_NATIONAL", region: "AU", gas: "CO2e", value: 0.63, unit: "kgCO2e/kWh", description: "Australia national average (AusLCI/DCCEEW 2024)" },
];

const WTT_FACTORS: FallbackEntry[] = [
  { subcategory: "PURCHASED_ELECTRICITY", region: "GLOBAL", gas: "CO2e", value: 0.12, unit: "tCO2e/unit", description: "WTT - purchased electricity" },
  { subcategory: "STATIONARY_FUEL", region: "GLOBAL", gas: "CO2e", value: 0.18, unit: "tCO2e/unit", description: "WTT - stationary fuel" },
  { subcategory: "PURCHASED_HEAT_STEAM_COOLING", region: "GLOBAL", gas: "CO2e", value: 0.12, unit: "tCO2e/unit", description: "WTT - purchased heat/steam/cooling" },
];

const TD_FACTORS: FallbackEntry[] = [
  { subcategory: "PURCHASED_ELECTRICITY", region: "GLOBAL", gas: "CO2e", value: 0.08, unit: "tCO2e/unit", description: "T&D losses - purchased electricity" },
  { subcategory: "STATIONARY_FUEL", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/unit", description: "T&D losses - stationary fuel (none)" },
  { subcategory: "PURCHASED_HEAT_STEAM_COOLING", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/unit", description: "T&D losses - heat/steam/cooling (none)" },
];

const POSTCODE_GRID: FallbackEntry[] = [
  { subcategory: "EC", region: "UK", gas: "CO2e", value: 0.180, unit: "kgCO2e/kWh", description: "London EC grid EF" },
  { subcategory: "WC", region: "UK", gas: "CO2e", value: 0.180, unit: "kgCO2e/kWh", description: "London WC grid EF" },
  { subcategory: "SW", region: "UK", gas: "CO2e", value: 0.185, unit: "kgCO2e/kWh", description: "London SW grid EF" },
  { subcategory: "SE", region: "UK", gas: "CO2e", value: 0.190, unit: "kgCO2e/kWh", description: "London SE grid EF" },
  { subcategory: "W", region: "UK", gas: "CO2e", value: 0.185, unit: "kgCO2e/kWh", description: "London W grid EF" },
  { subcategory: "N", region: "UK", gas: "CO2e", value: 0.195, unit: "kgCO2e/kWh", description: "London N grid EF" },
  { subcategory: "NW", region: "UK", gas: "CO2e", value: 0.195, unit: "kgCO2e/kWh", description: "London NW grid EF" },
  { subcategory: "E", region: "UK", gas: "CO2e", value: 0.195, unit: "kgCO2e/kWh", description: "London E grid EF" },
  { subcategory: "G", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland G grid EF" },
  { subcategory: "EH", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland EH grid EF" },
  { subcategory: "DD", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland DD grid EF" },
  { subcategory: "AB", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland AB grid EF" },
  { subcategory: "KY", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland KY grid EF" },
  { subcategory: "PA", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland PA grid EF" },
  { subcategory: "FK", region: "UK", gas: "CO2e", value: 0.140, unit: "kgCO2e/kWh", description: "Scotland FK grid EF" },
  { subcategory: "NE", region: "UK", gas: "CO2e", value: 0.200, unit: "kgCO2e/kWh", description: "North East NE grid EF" },
  { subcategory: "SR", region: "UK", gas: "CO2e", value: 0.200, unit: "kgCO2e/kWh", description: "North East SR grid EF" },
  { subcategory: "DH", region: "UK", gas: "CO2e", value: 0.200, unit: "kgCO2e/kWh", description: "North East DH grid EF" },
  { subcategory: "DL", region: "UK", gas: "CO2e", value: 0.200, unit: "kgCO2e/kWh", description: "North East DL grid EF" },
  { subcategory: "TS", region: "UK", gas: "CO2e", value: 0.200, unit: "kgCO2e/kWh", description: "North East TS grid EF" },
  { subcategory: "YO", region: "UK", gas: "CO2e", value: 0.210, unit: "kgCO2e/kWh", description: "Yorkshire YO grid EF" },
  { subcategory: "LS", region: "UK", gas: "CO2e", value: 0.210, unit: "kgCO2e/kWh", description: "Yorkshire LS grid EF" },
  { subcategory: "BD", region: "UK", gas: "CO2e", value: 0.210, unit: "kgCO2e/kWh", description: "Yorkshire BD grid EF" },
  { subcategory: "HU", region: "UK", gas: "CO2e", value: 0.210, unit: "kgCO2e/kWh", description: "Yorkshire HU grid EF" },
  { subcategory: "M", region: "UK", gas: "CO2e", value: 0.210, unit: "kgCO2e/kWh", description: "Manchester M grid EF" },
  { subcategory: "B", region: "UK", gas: "CO2e", value: 0.215, unit: "kgCO2e/kWh", description: "Midlands B grid EF" },
  { subcategory: "LE", region: "UK", gas: "CO2e", value: 0.215, unit: "kgCO2e/kWh", description: "Midlands LE grid EF" },
  { subcategory: "NG", region: "UK", gas: "CO2e", value: 0.215, unit: "kgCO2e/kWh", description: "Midlands NG grid EF" },
  { subcategory: "OX", region: "UK", gas: "CO2e", value: 0.195, unit: "kgCO2e/kWh", description: "South East OX grid EF" },
  { subcategory: "NY", region: "US", gas: "CO2e", value: 0.280, unit: "kgCO2e/kWh", description: "New York grid EF" },
  { subcategory: "CA", region: "US", gas: "CO2e", value: 0.180, unit: "kgCO2e/kWh", description: "California grid EF" },
  { subcategory: "TX", region: "US", gas: "CO2e", value: 0.320, unit: "kgCO2e/kWh", description: "Texas grid EF" },
  { subcategory: "FL", region: "US", gas: "CO2e", value: 0.250, unit: "kgCO2e/kWh", description: "Florida grid EF" },
  { subcategory: "IL", region: "US", gas: "CO2e", value: 0.260, unit: "kgCO2e/kWh", description: "Illinois grid EF" },
];

// ── FUEL COMBUSTION ──────────────────────────────────────────
const FUEL_COMBUSTION: FallbackEntry[] = [
  { subcategory: "DIESEL", region: "GLOBAL", gas: "CO2e", value: 2.68, unit: "kgCO2e/L", description: "Diesel combustion (Scope 1)" },
  { subcategory: "PETROL", region: "GLOBAL", gas: "CO2e", value: 2.31, unit: "kgCO2e/L", description: "Petrol/automotive gasoline (Scope 1)" },
  { subcategory: "LPG", region: "GLOBAL", gas: "CO2e", value: 1.60, unit: "kgCO2e/L", description: "LPG combustion (Scope 1)" },
  { subcategory: "NATURAL_GAS", region: "GLOBAL", gas: "CO2e", value: 2.02, unit: "kgCO2e/L", description: "Natural gas (per litre equivalent)" },
  { subcategory: "JET_A", region: "GLOBAL", gas: "CO2e", value: 3.15, unit: "kgCO2e/L", description: "Jet A fuel combustion" },
  { subcategory: "LNG", region: "GLOBAL", gas: "CO2e", value: 2.75, unit: "kgCO2e/L", description: "LNG combustion" },
  { subcategory: "CNG", region: "GLOBAL", gas: "CO2e", value: 2.50, unit: "kgCO2e/L", description: "CNG combustion (per litre eq.)" },
  { subcategory: "MARINE_FUEL", region: "GLOBAL", gas: "CO2e", value: 3.11, unit: "kgCO2e/L", description: "Marine fuel combustion" },
  { subcategory: "ELECTRICITY", region: "GLOBAL", gas: "CO2e", value: 0, unit: "kgCO2e/L", description: "Electricity (no direct combustion)" },
  { subcategory: "FUEL_OIL", region: "GLOBAL", gas: "CO2e", value: 2.95, unit: "kgCO2e/L", description: "Fuel oil combustion" },
  { subcategory: "COAL", region: "GLOBAL", gas: "CO2e", value: 2.42, unit: "kgCO2e/kg", description: "Coal combustion" },
  { subcategory: "COKE", region: "GLOBAL", gas: "CO2e", value: 2.87, unit: "kgCO2e/kg", description: "Coke combustion" },
  { subcategory: "WOOD", region: "GLOBAL", gas: "CO2e", value: 0.39, unit: "kgCO2e/kg", description: "Wood/biomass combustion" },
];

const FUEL_WTT: FallbackEntry[] = [
  { subcategory: "DIESEL", region: "GLOBAL", gas: "CO2e", value: 0.48, unit: "kgCO2e/L", description: "WTT - diesel upstream" },
  { subcategory: "PETROL", region: "GLOBAL", gas: "CO2e", value: 0.42, unit: "kgCO2e/L", description: "WTT - petrol upstream" },
  { subcategory: "JET_A", region: "GLOBAL", gas: "CO2e", value: 0.57, unit: "kgCO2e/L", description: "WTT - jet fuel upstream" },
  { subcategory: "LNG", region: "GLOBAL", gas: "CO2e", value: 0.50, unit: "kgCO2e/L", description: "WTT - LNG upstream" },
  { subcategory: "CNG", region: "GLOBAL", gas: "CO2e", value: 0.45, unit: "kgCO2e/L", description: "WTT - CNG upstream" },
  { subcategory: "MARINE_FUEL", region: "GLOBAL", gas: "CO2e", value: 0.56, unit: "kgCO2e/L", description: "WTT - marine fuel upstream" },
  { subcategory: "ELECTRICITY", region: "GLOBAL", gas: "CO2e", value: 0.15, unit: "kgCO2e/kWh", description: "WTT - electricity upstream" },
  { subcategory: "NATURAL_GAS", region: "GLOBAL", gas: "CO2e", value: 0.37, unit: "kgCO2e/L", description: "WTT - natural gas upstream" },
];

// ── VEHICLE DISTANCE ─────────────────────────────────────────
const VEHICLE_DISTANCE: FallbackEntry[] = [
  { subcategory: "CAR", region: "GLOBAL", gas: "CO2e", value: 0.192, unit: "tCO2e/km", description: "Passenger car distance EF" },
  { subcategory: "SUV", region: "GLOBAL", gas: "CO2e", value: 0.245, unit: "tCO2e/km", description: "SUV distance EF" },
  { subcategory: "VAN", region: "GLOBAL", gas: "CO2e", value: 0.281, unit: "tCO2e/km", description: "Van distance EF" },
  { subcategory: "TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.812, unit: "tCO2e/km", description: "Truck distance EF" },
  { subcategory: "LIGHT_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.350, unit: "tCO2e/km", description: "Light truck distance EF" },
  { subcategory: "HEAVY_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.812, unit: "tCO2e/km", description: "Heavy truck distance EF" },
  { subcategory: "BUS", region: "GLOBAL", gas: "CO2e", value: 0.650, unit: "tCO2e/km", description: "Bus distance EF" },
  { subcategory: "WTT_CAR", region: "GLOBAL", gas: "CO2e", value: 0.040, unit: "tCO2e/km", description: "WTT - car upstream" },
  { subcategory: "WTT_SUV", region: "GLOBAL", gas: "CO2e", value: 0.050, unit: "tCO2e/km", description: "WTT - SUV upstream" },
  { subcategory: "WTT_VAN", region: "GLOBAL", gas: "CO2e", value: 0.058, unit: "tCO2e/km", description: "WTT - van upstream" },
  { subcategory: "WTT_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.160, unit: "tCO2e/km", description: "WTT - truck upstream" },
  { subcategory: "WTT_LIGHT_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.070, unit: "tCO2e/km", description: "WTT - light truck upstream" },
  { subcategory: "WTT_HEAVY_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.160, unit: "tCO2e/km", description: "WTT - heavy truck upstream" },
  { subcategory: "WTT_BUS", region: "GLOBAL", gas: "CO2e", value: 0.130, unit: "tCO2e/km", description: "WTT - bus upstream" },
];

const VEHICLE_DISTANCE_WTT: FallbackEntry[] = [
  { subcategory: "CAR", region: "GLOBAL", gas: "CO2e", value: 0.040, unit: "tCO2e/km", description: "WTT - car" },
  { subcategory: "SUV", region: "GLOBAL", gas: "CO2e", value: 0.050, unit: "tCO2e/km", description: "WTT - SUV" },
  { subcategory: "VAN", region: "GLOBAL", gas: "CO2e", value: 0.058, unit: "tCO2e/km", description: "WTT - van" },
  { subcategory: "TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.160, unit: "tCO2e/km", description: "WTT - truck" },
  { subcategory: "LIGHT_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.070, unit: "tCO2e/km", description: "WTT - light truck" },
  { subcategory: "HEAVY_TRUCK", region: "GLOBAL", gas: "CO2e", value: 0.160, unit: "tCO2e/km", description: "WTT - heavy truck" },
  { subcategory: "BUS", region: "GLOBAL", gas: "CO2e", value: 0.130, unit: "tCO2e/km", description: "WTT - bus" },
];

// ── CABIN CLASS (Business Travel) ────────────────────────────
const CABIN_CLASS: FallbackEntry[] = [
  { subcategory: "ECONOMY_SHORT", region: "GLOBAL", gas: "CO2e", value: 0.158, unit: "kgCO2e/km", description: "Economy class, short-haul (<=785 km)" },
  { subcategory: "ECONOMY_MEDIUM", region: "GLOBAL", gas: "CO2e", value: 0.115, unit: "kgCO2e/km", description: "Economy class, medium-haul (785-3700 km)" },
  { subcategory: "ECONOMY_LONG", region: "GLOBAL", gas: "CO2e", value: 0.092, unit: "kgCO2e/km", description: "Economy class, long-haul (>3700 km)" },
  { subcategory: "PREMIUM_ECONOMY_SHORT", region: "GLOBAL", gas: "CO2e", value: 0.205, unit: "kgCO2e/km", description: "Premium economy, short-haul" },
  { subcategory: "PREMIUM_ECONOMY_MEDIUM", region: "GLOBAL", gas: "CO2e", value: 0.150, unit: "kgCO2e/km", description: "Premium economy, medium-haul" },
  { subcategory: "PREMIUM_ECONOMY_LONG", region: "GLOBAL", gas: "CO2e", value: 0.120, unit: "kgCO2e/km", description: "Premium economy, long-haul" },
  { subcategory: "BUSINESS_SHORT", region: "GLOBAL", gas: "CO2e", value: 0.395, unit: "kgCO2e/km", description: "Business class, short-haul" },
  { subcategory: "BUSINESS_MEDIUM", region: "GLOBAL", gas: "CO2e", value: 0.288, unit: "kgCO2e/km", description: "Business class, medium-haul" },
  { subcategory: "BUSINESS_LONG", region: "GLOBAL", gas: "CO2e", value: 0.230, unit: "kgCO2e/km", description: "Business class, long-haul" },
  { subcategory: "FIRST_SHORT", region: "GLOBAL", gas: "CO2e", value: 0.553, unit: "kgCO2e/km", description: "First class, short-haul" },
  { subcategory: "FIRST_MEDIUM", region: "GLOBAL", gas: "CO2e", value: 0.403, unit: "kgCO2e/km", description: "First class, medium-haul" },
  { subcategory: "FIRST_LONG", region: "GLOBAL", gas: "CO2e", value: 0.322, unit: "kgCO2e/km", description: "First class, long-haul" },
];

// ── GLEC FREIGHT (Transport) ─────────────────────────────────
const TRANSPORT_MODE: FallbackEntry[] = [
  { subcategory: "ROAD_VAN", region: "GLOBAL", gas: "CO2e", value: 0.15, unit: "tCO2e/tonne-km", description: "GLEC road light van" },
  { subcategory: "ROAD_MEDIUM_VAN", region: "GLOBAL", gas: "CO2e", value: 0.18, unit: "tCO2e/tonne-km", description: "GLEC road medium van" },
  { subcategory: "ROAD_RIGID_HGV", region: "GLOBAL", gas: "CO2e", value: 0.10, unit: "tCO2e/tonne-km", description: "GLEC road rigid HGV" },
  { subcategory: "ROAD_ARTICULATED_HGV", region: "GLOBAL", gas: "CO2e", value: 0.08, unit: "tCO2e/tonne-km", description: "GLEC road articulated HGV" },
  { subcategory: "ROAD_REFRIGERATED_HGV", region: "GLOBAL", gas: "CO2e", value: 0.14, unit: "tCO2e/tonne-km", description: "GLEC road refrigerated HGV" },
  { subcategory: "RAIL_FREIGHT_TRAIN", region: "GLOBAL", gas: "CO2e", value: 0.028, unit: "tCO2e/tonne-km", description: "GLEC rail freight train" },
  { subcategory: "RAIL_INTERMODAL", region: "GLOBAL", gas: "CO2e", value: 0.025, unit: "tCO2e/tonne-km", description: "GLEC rail intermodal" },
  { subcategory: "SEA_CONTAINER_SHIP", region: "GLOBAL", gas: "CO2e", value: 0.013, unit: "tCO2e/tonne-km", description: "GLEC sea container ship" },
  { subcategory: "SEA_BULK_CARRIER", region: "GLOBAL", gas: "CO2e", value: 0.011, unit: "tCO2e/tonne-km", description: "GLEC sea bulk carrier" },
  { subcategory: "SEA_TANKER", region: "GLOBAL", gas: "CO2e", value: 0.015, unit: "tCO2e/tonne-km", description: "GLEC sea tanker" },
  { subcategory: "SEA_RO_RO", region: "GLOBAL", gas: "CO2e", value: 0.017, unit: "tCO2e/tonne-km", description: "GLEC sea Ro-Ro" },
  { subcategory: "AIR_CARGO", region: "GLOBAL", gas: "CO2e", value: 0.58, unit: "tCO2e/tonne-km", description: "GLEC air cargo aircraft" },
  { subcategory: "AIR_EXPRESS", region: "GLOBAL", gas: "CO2e", value: 0.62, unit: "tCO2e/tonne-km", description: "GLEC air express freighter" },
  { subcategory: "PURCHASED_GOODS_ROAD", region: "GLOBAL", gas: "CO2e", value: 0.062, unit: "tCO2e/tonne-km", description: "Purchased goods road freight" },
  { subcategory: "PURCHASED_GOODS_SEA", region: "GLOBAL", gas: "CO2e", value: 0.003, unit: "tCO2e/tonne-km", description: "Purchased goods sea freight" },
  { subcategory: "PURCHASED_GOODS_AIR", region: "GLOBAL", gas: "CO2e", value: 0.512, unit: "tCO2e/tonne-km", description: "Purchased goods air freight" },
  { subcategory: "WASTE_ROAD", region: "GLOBAL", gas: "CO2e", value: 0.00092, unit: "tCO2e/tonne-km", description: "Waste transport road" },
  { subcategory: "WASTE_RAIL", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/tonne-km", description: "Waste transport rail" },
  { subcategory: "WASTE_WATER", region: "GLOBAL", gas: "CO2e", value: 0.00015, unit: "tCO2e/tonne-km", description: "Waste transport water" },
];

// ── WASTE TREATMENT ──────────────────────────────────────────
const TREATMENT: FallbackEntry[] = [
  { subcategory: "LANDFILL", region: "GLOBAL", gas: "CO2e", value: 0.5, unit: "tCO2e/tonne", description: "Landfill treatment" },
  { subcategory: "RECYCLED", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "Recycling treatment (net zero)" },
  { subcategory: "COMPOSTED", region: "GLOBAL", gas: "CO2e", value: 0.1, unit: "tCO2e/tonne", description: "Composting treatment" },
  { subcategory: "INCINERATED_NO_ENERGY", region: "GLOBAL", gas: "CO2e", value: 0.7, unit: "tCO2e/tonne", description: "Incineration without energy recovery" },
  { subcategory: "INCINERATED_WITH_ENERGY", region: "GLOBAL", gas: "CO2e", value: 0.3, unit: "tCO2e/tonne", description: "Incineration with energy recovery" },
  { subcategory: "REUSED", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "Reuse treatment (net zero)" },
  { subcategory: "AU_LANDFILL", region: "AU", gas: "CO2e", value: 0.45, unit: "tCO2e/tonne", description: "AU landfill (AusLCI/National Waste Report 2024)" },
  { subcategory: "AU_INCINERATION", region: "AU", gas: "CO2e", value: 0.38, unit: "tCO2e/tonne", description: "AU incineration (AusLCI 2024)" },
  { subcategory: "AU_RECYCLING_STEEL", region: "AU", gas: "CO2e", value: 0.02, unit: "tCO2e/tonne", description: "AU recycling steel (ICE Database)" },
  { subcategory: "AU_RECYCLING_PAPER", region: "AU", gas: "CO2e", value: 0.01, unit: "tCO2e/tonne", description: "AU recycling paper (AusLCI 2024)" },
  { subcategory: "AU_RECYCLING_PLASTIC", region: "AU", gas: "CO2e", value: 0.05, unit: "tCO2e/tonne", description: "AU recycling plastic (AusLCI 2024)" },
  { subcategory: "AU_COMPOSTING_ORGANIC", region: "AU", gas: "CO2e", value: 0.01, unit: "tCO2e/tonne", description: "AU composting organic (AusLCI 2024)" },
];

const WASTE_MATERIAL: FallbackEntry[] = [
  { subcategory: "GENERAL_WASTE", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "General waste biogenic EF" },
  { subcategory: "RECYCLING", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "Recycling biogenic EF" },
  { subcategory: "ORGANICS", region: "GLOBAL", gas: "CO2e", value: 0.25, unit: "tCO2e/tonne", description: "Organics biogenic EF" },
  { subcategory: "E_WASTE", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "E-waste biogenic EF" },
  { subcategory: "HAZARDOUS", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "Hazardous waste biogenic EF" },
  { subcategory: "OTHER", region: "GLOBAL", gas: "CO2e", value: 0, unit: "tCO2e/tonne", description: "Other waste biogenic EF" },
  { subcategory: "DENSITY_GENERAL", region: "GLOBAL", gas: "ALL", value: 0.15, unit: "kg/L", description: "General waste density" },
  { subcategory: "DENSITY_RECYCLING", region: "GLOBAL", gas: "ALL", value: 0.06, unit: "kg/L", description: "Recycling density" },
  { subcategory: "DENSITY_ORGANICS", region: "GLOBAL", gas: "ALL", value: 0.25, unit: "kg/L", description: "Organics density" },
  { subcategory: "DENSITY_E_WASTE", region: "GLOBAL", gas: "ALL", value: 0.10, unit: "kg/L", description: "E-waste density" },
  { subcategory: "DENSITY_HAZARDOUS", region: "GLOBAL", gas: "ALL", value: 0.20, unit: "kg/L", description: "Hazardous waste density" },
  { subcategory: "DENSITY_OTHER", region: "GLOBAL", gas: "ALL", value: 0.12, unit: "kg/L", description: "Other waste density" },
];

const WASTEWATER: FallbackEntry[] = [
  { subcategory: "TREATMENT_EF", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/kL", description: "Wastewater treatment EF" },
  { subcategory: "MCF_MUNICIPAL", region: "GLOBAL", gas: "CO2e", value: 0.3, unit: "dimensionless", description: "Methane correction factor - municipal" },
  { subcategory: "MCF_ONSITE", region: "GLOBAL", gas: "CO2e", value: 0.1, unit: "dimensionless", description: "Methane correction factor - onsite" },
  { subcategory: "CH4_MAX_PER_KG_COD", region: "GLOBAL", gas: "CH4", value: 0.25, unit: "kgCH4/kgCOD", description: "Max CH4 per kg COD" },
];

// ── GWP ──────────────────────────────────────────────────────
const GWP: FallbackEntry[] = [
  { subcategory: "CO2_AR5", region: "GLOBAL", gas: "CO2", value: 1, unit: "dimensionless", description: "GWP-100 AR5 CO2" },
  { subcategory: "CH4_AR5", region: "GLOBAL", gas: "CH4", value: 28, unit: "dimensionless", description: "GWP-100 AR5 CH4" },
  { subcategory: "N2O_AR5", region: "GLOBAL", gas: "N2O", value: 265, unit: "dimensionless", description: "GWP-100 AR5 N2O" },
  { subcategory: "CO2_AR6", region: "GLOBAL", gas: "CO2", value: 1, unit: "dimensionless", description: "GWP-100 AR6 CO2" },
  { subcategory: "CH4_AR6", region: "GLOBAL", gas: "CH4", value: 27, unit: "dimensionless", description: "GWP-100 AR6 CH4" },
  { subcategory: "N2O_AR6", region: "GLOBAL", gas: "N2O", value: 273, unit: "dimensionless", description: "GWP-100 AR6 N2O" },
  { subcategory: "SF6_AR5", region: "GLOBAL", gas: "SF6", value: 23500, unit: "dimensionless", description: "GWP-100 AR5 SF6" },
  { subcategory: "HFC134a_AR5", region: "GLOBAL", gas: "HFC134a", value: 1530, unit: "dimensionless", description: "GWP-100 AR5 HFC-134a" },
  { subcategory: "NF3_AR5", region: "GLOBAL", gas: "NF3", value: 17200, unit: "dimensionless", description: "GWP-100 AR5 NF3" },
];

const REFRIGERANT_GWP: FallbackEntry[] = [
  { subcategory: "R-22", region: "GLOBAL", gas: "HCFC-22", value: 1810, unit: "dimensionless", description: "Chlorodifluoromethane (HCFC-22)" },
  { subcategory: "R-134a", region: "GLOBAL", gas: "HFC-134a", value: 1530, unit: "dimensionless", description: "1,1,1,2-Tetrafluoroethane (HFC-134a)" },
  { subcategory: "R-410A", region: "GLOBAL", gas: "HFC-blend", value: 2256, unit: "dimensionless", description: "R-410A (HFC-32/HFC-125 blend)" },
  { subcategory: "R-404A", region: "GLOBAL", gas: "HFC-blend", value: 3943, unit: "dimensionless", description: "R-404A (HFC blend)" },
  { subcategory: "R-407C", region: "GLOBAL", gas: "HFC-blend", value: 1774, unit: "dimensionless", description: "R-407C (HFC blend)" },
  { subcategory: "R-32", region: "GLOBAL", gas: "HFC-32", value: 771, unit: "dimensionless", description: "Difluoromethane (HFC-32)" },
  { subcategory: "R-290", region: "GLOBAL", gas: "HC-290", value: 3, unit: "dimensionless", description: "Propane (HC-290)" },
  { subcategory: "R-744", region: "GLOBAL", gas: "CO2", value: 1, unit: "dimensionless", description: "Carbon Dioxide (CO2)" },
  { subcategory: "R-717", region: "GLOBAL", gas: "NH3", value: 0, unit: "dimensionless", description: "Ammonia (NH3)" },
  { subcategory: "R-123", region: "GLOBAL", gas: "HCFC-123", value: 79, unit: "dimensionless", description: "2,2-Dichloro-1,1,1-trifluoroethane" },
  { subcategory: "R-245fa", region: "GLOBAL", gas: "HFC-245fa", value: 1030, unit: "dimensionless", description: "1,1,1,3,3-Pentafluoropropane" },
  { subcategory: "R-507", region: "GLOBAL", gas: "HFC-blend", value: 3985, unit: "dimensionless", description: "R-507 (HFC blend)" },
  { subcategory: "R-600a", region: "GLOBAL", gas: "HC-600a", value: 3, unit: "dimensionless", description: "Isobutane (HC-600a)" },
  { subcategory: "R-1234yf", region: "GLOBAL", gas: "HFO-1234yf", value: 4, unit: "dimensionless", description: "2,3,3,3-Tetrafluoropropene (HFO-1234yf)" },
  { subcategory: "R-452A", region: "GLOBAL", gas: "HFC-blend", value: 2140, unit: "dimensionless", description: "R-452A (HFC blend)" },
  { subcategory: "R-448A", region: "GLOBAL", gas: "HFC-blend", value: 1387, unit: "dimensionless", description: "R-448A (HFC blend)" },
  { subcategory: "R-449A", region: "GLOBAL", gas: "HFC-blend", value: 1397, unit: "dimensionless", description: "R-449A (HFC blend)" },
  { subcategory: "R-513A", region: "GLOBAL", gas: "HFC/HFO-blend", value: 631, unit: "dimensionless", description: "R-513A (HFC/HFO blend)" },
];

const EQUIPMENT_LEAK_RATE: FallbackEntry[] = [
  { subcategory: "COMMERCIAL_AC", region: "GLOBAL", gas: "ALL", value: 0.10, unit: "fraction", description: "Commercial AC leak rate" },
  { subcategory: "RESIDENTIAL_AC", region: "GLOBAL", gas: "ALL", value: 0.05, unit: "fraction", description: "Residential AC leak rate" },
  { subcategory: "COMMERCIAL_REFRIGERATION", region: "GLOBAL", gas: "ALL", value: 0.15, unit: "fraction", description: "Commercial refrigeration leak rate" },
  { subcategory: "TRANSPORT_REFRIGERATION", region: "GLOBAL", gas: "ALL", value: 0.20, unit: "fraction", description: "Transport refrigeration leak rate" },
  { subcategory: "INDUSTRIAL_REFRIGERATION", region: "GLOBAL", gas: "ALL", value: 0.12, unit: "fraction", description: "Industrial refrigeration leak rate" },
  { subcategory: "CHILLERS", region: "GLOBAL", gas: "ALL", value: 0.08, unit: "fraction", description: "Chillers leak rate" },
  { subcategory: "DOMESTIC_FRIDGE", region: "GLOBAL", gas: "ALL", value: 0.03, unit: "fraction", description: "Domestic fridge leak rate" },
];

// ── INDUSTRIAL PROCESS ───────────────────────────────────────
const INDUSTRIAL_PROCESS: FallbackEntry[] = [
  { subcategory: "CEMENT_PRODUCTION", region: "GLOBAL", gas: "CO2e", value: 0.525, unit: "tCO2e/tonne", description: "Cement production intensity" },
  { subcategory: "IRON_STEEL", region: "GLOBAL", gas: "CO2e", value: 1.85, unit: "tCO2e/tonne", description: "Iron & steel production intensity" },
  { subcategory: "AMMONIA_PRODUCTION", region: "GLOBAL", gas: "CO2e", value: 1.6, unit: "tCO2e/tonne", description: "Ammonia production intensity" },
  { subcategory: "NITRIC_ACID", region: "GLOBAL", gas: "CO2e", value: 0.3, unit: "tCO2e/tonne", description: "Nitric acid production intensity" },
  { subcategory: "GLASS_MANUFACTURING", region: "GLOBAL", gas: "CO2e", value: 0.21, unit: "tCO2e/tonne", description: "Glass manufacturing intensity" },
];

// ── BUILDING INTENSITY (Leased Assets) ───────────────────────
const BUILDING_INTENSITY: FallbackEntry[] = [
  { subcategory: "OFFICE_TENANT", region: "GLOBAL", gas: "CO2e", value: 0.045, unit: "tCO2e/sqm/year", description: "Office tenant intensity" },
  { subcategory: "OFFICE_BASE", region: "GLOBAL", gas: "CO2e", value: 0.015, unit: "tCO2e/sqm/year", description: "Office base building intensity" },
  { subcategory: "WAREHOUSE_TENANT", region: "GLOBAL", gas: "CO2e", value: 0.025, unit: "tCO2e/sqm/year", description: "Warehouse tenant intensity" },
  { subcategory: "WAREHOUSE_BASE", region: "GLOBAL", gas: "CO2e", value: 0.008, unit: "tCO2e/sqm/year", description: "Warehouse base building intensity" },
  { subcategory: "INDUSTRIAL_TENANT", region: "GLOBAL", gas: "CO2e", value: 0.035, unit: "tCO2e/sqm/year", description: "Industrial tenant intensity" },
  { subcategory: "INDUSTRIAL_BASE", region: "GLOBAL", gas: "CO2e", value: 0.010, unit: "tCO2e/sqm/year", description: "Industrial base building intensity" },
  { subcategory: "RETAIL_TENANT", region: "GLOBAL", gas: "CO2e", value: 0.040, unit: "tCO2e/sqm/year", description: "Retail tenant intensity" },
  { subcategory: "RETAIL_BASE", region: "GLOBAL", gas: "CO2e", value: 0.012, unit: "tCO2e/sqm/year", description: "Retail base building intensity" },
  { subcategory: "OTHER_TENANT", region: "GLOBAL", gas: "CO2e", value: 0.030, unit: "tCO2e/sqm/year", description: "Other tenant intensity" },
  { subcategory: "OTHER_BASE", region: "GLOBAL", gas: "CO2e", value: 0.010, unit: "tCO2e/sqm/year", description: "Other base building intensity" },
];

// ── INTENSITY (Franchises) ───────────────────────────────────
const INTENSITY: FallbackEntry[] = [
  { subcategory: "RETAIL_DRY_GOODS", region: "GLOBAL", gas: "CO2e", value: 0.035, unit: "tCO2e/sqm/year", description: "Retail dry goods franchise intensity" },
  { subcategory: "FOOD_SERVICE_QSR", region: "GLOBAL", gas: "CO2e", value: 0.055, unit: "tCO2e/sqm/year", description: "QSR food service franchise intensity" },
  { subcategory: "SERVICES_GYM", region: "GLOBAL", gas: "CO2e", value: 0.030, unit: "tCO2e/sqm/year", description: "Gym/fitness franchise intensity" },
  { subcategory: "OTHER_FRANCHISE", region: "GLOBAL", gas: "CO2e", value: 0.035, unit: "tCO2e/sqm/year", description: "Other franchise intensity" },
  { subcategory: "QSR_REFRIGERANT_CHARGE", region: "GLOBAL", gas: "ALL", value: 0.12, unit: "kg/sqm", description: "QSR refrigerant charge per sqm" },
  { subcategory: "QSR_ANNUAL_LEAK_RATE", region: "GLOBAL", gas: "ALL", value: 0.25, unit: "fraction", description: "QSR annual refrigerant leak rate" },
  { subcategory: "QSR_DEFAULT_GWP", region: "GLOBAL", gas: "ALL", value: 2088, unit: "dimensionless", description: "QSR default refrigerant GWP" },
  { subcategory: "COMMERCIAL_VAN_EMISSIONS", region: "GLOBAL", gas: "CO2e", value: 4.5, unit: "tCO2e/vehicle/year", description: "Average commercial van emissions" },
];

// ── EEIO ─────────────────────────────────────────────────────
const EEIO: FallbackEntry[] = [
  { subcategory: "AIR_TRAVEL", region: "GLOBAL", gas: "CO2e", value: 0.00045, unit: "tCO2e/$", description: "EEIO - air travel" },
  { subcategory: "ROAD_RAIL_TRAVEL", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/$", description: "EEIO - road/rail travel" },
  { subcategory: "ACCOMMODATION", region: "GLOBAL", gas: "CO2e", value: 0.00028, unit: "tCO2e/$", description: "EEIO - accommodation" },
  { subcategory: "EVENT_SPACE", region: "GLOBAL", gas: "CO2e", value: 0.00038, unit: "tCO2e/$", description: "EEIO - event space" },
  { subcategory: "REAL_ESTATE", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/$", description: "EEIO - real estate" },
  { subcategory: "IT_EQUIPMENT", region: "GLOBAL", gas: "CO2e", value: 0.00025, unit: "tCO2e/$", description: "EEIO - IT equipment" },
  { subcategory: "HEAVY_MACHINERY", region: "GLOBAL", gas: "CO2e", value: 0.00045, unit: "tCO2e/$", description: "EEIO - heavy machinery" },
  { subcategory: "FLEET_VEHICLES", region: "GLOBAL", gas: "CO2e", value: 0.00030, unit: "tCO2e/$", description: "EEIO - fleet vehicles" },
  { subcategory: "SERVERS", region: "GLOBAL", gas: "CO2e", value: 0.00020, unit: "tCO2e/$", description: "EEIO - servers" },
  { subcategory: "OTHER_EQUIPMENT", region: "GLOBAL", gas: "CO2e", value: 0.00030, unit: "tCO2e/$", description: "EEIO - other equipment" },
  { subcategory: "FOOD_SERVICE", region: "GLOBAL", gas: "CO2e", value: 0.00032, unit: "tCO2e/$", description: "EEIO - food service (franchise)" },
  { subcategory: "RETAIL", region: "GLOBAL", gas: "CO2e", value: 0.00028, unit: "tCO2e/$", description: "EEIO - retail (franchise)" },
  { subcategory: "HEALTH_FITNESS", region: "GLOBAL", gas: "CO2e", value: 0.00022, unit: "tCO2e/$", description: "EEIO - health/fitness (franchise)" },
  { subcategory: "BUSINESS_SERVICES", region: "GLOBAL", gas: "CO2e", value: 0.00020, unit: "tCO2e/$", description: "EEIO - business services (franchise)" },
  { subcategory: "WASTE_MANAGEMENT", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/$", description: "EEIO - waste management" },
  { subcategory: "WATER_SEWER", region: "GLOBAL", gas: "CO2e", value: 0.00025, unit: "tCO2e/$", description: "EEIO - water/sewer" },
  { subcategory: "FREIGHT_TIER3", region: "GLOBAL", gas: "CO2e", value: 0.00040, unit: "tCO2e/$", description: "EEIO - freight (transport Tier 3)" },
  { subcategory: "WAREHOUSING_TIER3", region: "GLOBAL", gas: "CO2e", value: 0.00035, unit: "tCO2e/$", description: "EEIO - warehousing (transport Tier 3)" },
];

// ── MATERIAL (Product) ───────────────────────────────────────
const MATERIAL: FallbackEntry[] = [
  { subcategory: "STEEL_PRIMARY", region: "GLOBAL", gas: "CO2e", value: 1.46, unit: "tCO2e/tonne", description: "Primary steel (ICE Database v4)" },
  { subcategory: "STEEL_RECYCLED", region: "GLOBAL", gas: "CO2e", value: 0.42, unit: "tCO2e/tonne", description: "Recycled steel EAF (ICE Database v4)" },
  { subcategory: "CONCRETE", region: "GLOBAL", gas: "CO2e", value: 0.13, unit: "tCO2e/tonne", description: "Concrete (ICE Database v4)" },
  { subcategory: "ALUMINUM", region: "GLOBAL", gas: "CO2e", value: 8.24, unit: "tCO2e/tonne", description: "Aluminum (ICE Database v4)" },
  { subcategory: "GLASS", region: "GLOBAL", gas: "CO2e", value: 0.86, unit: "tCO2e/tonne", description: "Glass (ICE Database v4)" },
  { subcategory: "CEMENT", region: "GLOBAL", gas: "CO2e", value: 0.73, unit: "tCO2e/tonne", description: "Cement (ICE Database v4)" },
  { subcategory: "TIMBER_SOFTWOOD", region: "GLOBAL", gas: "CO2e", value: -1.64, unit: "tCO2e/tonne", description: "Timber softwood (carbon storage, ICE v4)" },
  { subcategory: "LAPTOP", region: "GLOBAL", gas: "CO2e", value: 180, unit: "kgCO2e/unit", description: "Laptop embodied emissions (EPA)" },
  { subcategory: "SMARTPHONE", region: "GLOBAL", gas: "CO2e", value: 55, unit: "kgCO2e/unit", description: "Smartphone embodied emissions (EPA)" },
  { subcategory: "DESKTOP_COMPUTER", region: "GLOBAL", gas: "CO2e", value: 350, unit: "kgCO2e/unit", description: "Desktop computer embodied emissions (EPA)" },
  { subcategory: "MONITOR", region: "GLOBAL", gas: "CO2e", value: 250, unit: "kgCO2e/unit", description: "Monitor embodied emissions (EPA)" },
  { subcategory: "PRINTER", region: "GLOBAL", gas: "CO2e", value: 65, unit: "kgCO2e/unit", description: "Printer embodied emissions (EPA)" },
  { subcategory: "TABLET", region: "GLOBAL", gas: "CO2e", value: 80, unit: "kgCO2e/unit", description: "Tablet embodied emissions (EPA)" },
  { subcategory: "SERVER", region: "GLOBAL", gas: "CO2e", value: 800, unit: "kgCO2e/unit", description: "Server embodied emissions (EPA)" },
  { subcategory: "ROUTER", region: "GLOBAL", gas: "CO2e", value: 30, unit: "kgCO2e/unit", description: "Router embodied emissions (EPA)" },
  { subcategory: "DESK_CHAIR", region: "GLOBAL", gas: "CO2e", value: 70, unit: "kgCO2e/unit", description: "Desk chair (DEFRA)" },
  { subcategory: "OFFICE_DESK", region: "GLOBAL", gas: "CO2e", value: 120, unit: "kgCO2e/unit", description: "Office desk (DEFRA)" },
  { subcategory: "FILING_CABINET", region: "GLOBAL", gas: "CO2e", value: 90, unit: "kgCO2e/unit", description: "Filing cabinet (DEFRA)" },
  { subcategory: "WHITEBOARD", region: "GLOBAL", gas: "CO2e", value: 40, unit: "kgCO2e/unit", description: "Whiteboard (DEFRA)" },
  { subcategory: "SAFETY_HELMET", region: "GLOBAL", gas: "CO2e", value: 3.5, unit: "kgCO2e/unit", description: "Safety helmet (DEFRA)" },
  { subcategory: "WORK_GLOVES", region: "GLOBAL", gas: "CO2e", value: 0.8, unit: "kgCO2e/unit", description: "Work gloves (DEFRA)" },
  { subcategory: "HIGH_VIS_VEST", region: "GLOBAL", gas: "CO2e", value: 1.2, unit: "kgCO2e/unit", description: "High-vis vest (DEFRA)" },
  { subcategory: "CARDBOARD_BOX", region: "GLOBAL", gas: "CO2e", value: 1.2, unit: "kgCO2e/unit", description: "Cardboard box (DEFRA)" },
  { subcategory: "PLASTIC_BOTTLE", region: "GLOBAL", gas: "CO2e", value: 0.08, unit: "kgCO2e/unit", description: "Plastic bottle (DEFRA)" },
  { subcategory: "PALLET", region: "GLOBAL", gas: "CO2e", value: 8.5, unit: "kgCO2e/unit", description: "Pallet (DEFRA)" },
];

// ── EMPLOYEE COMMUTING ───────────────────────────────────────
const NATIONAL_AVERAGE: FallbackEntry[] = [
  { subcategory: "UK_COMMUTING", region: "UK", gas: "CO2e", value: 0.35, unit: "tCO2e/FTE/year", description: "UK average commuting EF" },
  { subcategory: "UK_WFH", region: "UK", gas: "CO2e", value: 0.12, unit: "tCO2e/FTE/year", description: "UK average WFH EF" },
  { subcategory: "US_COMMUTING", region: "US", gas: "CO2e", value: 0.52, unit: "tCO2e/FTE/year", description: "US average commuting EF" },
  { subcategory: "US_WFH", region: "US", gas: "CO2e", value: 0.15, unit: "tCO2e/FTE/year", description: "US average WFH EF" },
  { subcategory: "EU_COMMUTING", region: "EU", gas: "CO2e", value: 0.30, unit: "tCO2e/FTE/year", description: "EU average commuting EF" },
  { subcategory: "EU_WFH", region: "EU", gas: "CO2e", value: 0.10, unit: "tCO2e/FTE/year", description: "EU average WFH EF" },
  { subcategory: "DEFAULT_COMMUTING", region: "GLOBAL", gas: "CO2e", value: 0.35, unit: "tCO2e/FTE/year", description: "Default commuting EF" },
  { subcategory: "DEFAULT_WFH", region: "GLOBAL", gas: "CO2e", value: 0.12, unit: "tCO2e/FTE/year", description: "Default WFH EF" },
  { subcategory: "DEFAULT_GRID_EF", region: "GLOBAL", gas: "CO2e", value: 0.212, unit: "kgCO2e/kWh", description: "Default grid EF for commuting" },
  { subcategory: "NATURAL_GAS_EF", region: "GLOBAL", gas: "CO2e", value: 0.184, unit: "kgCO2e/MJ", description: "Natural gas EF for WFH heating" },
  { subcategory: "IT_ENERGY", region: "GLOBAL", gas: "CO2e", value: 0.54, unit: "kWh/day", description: "IT energy per WFH day (EcoAct)" },
  { subcategory: "COOLING_ENERGY", region: "GLOBAL", gas: "CO2e", value: 0.26, unit: "kWh/day", description: "Cooling energy per WFH day (EcoAct)" },
  { subcategory: "HEATING_ENERGY", region: "GLOBAL", gas: "CO2e", value: 35, unit: "MJ/day", description: "Heating energy per WFH day (EcoAct)" },
];

// ── MOBILE COMBUSTION (COMMUTING) ────────────────────────────
const COMMUTING_EF: FallbackEntry[] = [
  { subcategory: "CAR", region: "GLOBAL", gas: "CO2e", value: 0.171, unit: "kgCO2e/km", description: "WTW car commuting EF" },
  { subcategory: "CARPOOL", region: "GLOBAL", gas: "CO2e", value: 0.171, unit: "kgCO2e/km", description: "WTW carpool commuting EF" },
  { subcategory: "TRAIN", region: "GLOBAL", gas: "CO2e", value: 0.041, unit: "kgCO2e/km", description: "WTW train commuting EF" },
  { subcategory: "BUS", region: "GLOBAL", gas: "CO2e", value: 0.089, unit: "kgCO2e/km", description: "WTW bus commuting EF" },
  { subcategory: "MOTORCYCLE", region: "GLOBAL", gas: "CO2e", value: 0.115, unit: "kgCO2e/km", description: "WTW motorcycle commuting EF" },
  { subcategory: "BICYCLE", region: "GLOBAL", gas: "CO2e", value: 0, unit: "kgCO2e/km", description: "WTW bicycle commuting EF" },
  { subcategory: "WALK", region: "GLOBAL", gas: "CO2e", value: 0, unit: "kgCO2e/km", description: "WTW walk commuting EF" },
  { subcategory: "OTHER", region: "GLOBAL", gas: "CO2e", value: 0.100, unit: "kgCO2e/km", description: "WTW other commuting EF" },
  { subcategory: "MOBILE_GRID_EF", region: "GLOBAL", gas: "CO2e", value: 0.5, unit: "kgCO2e/kWh", description: "Mobile combustion grid EF" },
];

// ── STORAGE INTENSITY (Warehousing) ──────────────────────────
const STORAGE_INTENSITY: FallbackEntry[] = [
  { subcategory: "AMBIENT", region: "GLOBAL", gas: "CO2e", value: 0.003, unit: "tCO2e/sqm/day", description: "Ambient storage intensity" },
  { subcategory: "CHILLED", region: "GLOBAL", gas: "CO2e", value: 0.008, unit: "tCO2e/sqm/day", description: "Chilled storage intensity" },
  { subcategory: "FROZEN", region: "GLOBAL", gas: "CO2e", value: 0.015, unit: "tCO2e/sqm/day", description: "Frozen storage intensity" },
];

// ── EQUIPMENT LOAD FACTORS (Leased Assets) ───────────────────
const EQUIPMENT_LOAD: FallbackEntry[] = [
  { subcategory: "IT_EQUIPMENT", region: "GLOBAL", gas: "ALL", value: 0.5, unit: "fraction", description: "IT equipment load factor" },
  { subcategory: "HEAVY_MACHINERY", region: "GLOBAL", gas: "ALL", value: 0.7, unit: "fraction", description: "Heavy machinery load factor" },
  { subcategory: "FLEET_VEHICLES", region: "GLOBAL", gas: "ALL", value: 0.6, unit: "fraction", description: "Fleet vehicles load factor" },
  { subcategory: "SERVERS", region: "GLOBAL", gas: "ALL", value: 0.8, unit: "fraction", description: "Servers load factor" },
  { subcategory: "OTHER", region: "GLOBAL", gas: "ALL", value: 0.5, unit: "fraction", description: "Other equipment load factor" },
];

// ── HOTEL STAY (Business Travel) ─────────────────────────────
const HOTEL_STAY: FallbackEntry[] = [
  { subcategory: "CHSB_US", region: "US", gas: "CO2e", value: 18.72, unit: "kgCO2e/room-night", description: "CHSB 2026 US hotel stay" },
  { subcategory: "CHSB_UK", region: "UK", gas: "CO2e", value: 15.40, unit: "kgCO2e/room-night", description: "CHSB 2026 UK hotel stay" },
  { subcategory: "CHSB_AU", region: "AU", gas: "CO2e", value: 16.80, unit: "kgCO2e/room-night", description: "CHSB 2026 AU hotel stay" },
  { subcategory: "CHSB_GLOBAL", region: "GLOBAL", gas: "CO2e", value: 17.50, unit: "kgCO2e/room-night", description: "CHSB 2026 global average hotel stay" },
];

// ── MATERIAL (Product Emission Factors) — merged into MATERIAL array above
// PRODUCT_EF entries have been merged directly into the MATERIAL array

// ── MASTER FALLBACK MAP ──────────────────────────────────────
export const HARDCODED_FALLBACKS: Record<EFCategory, FallbackEntry[]> = {
  GRID_EF,
  FUEL_COMBUSTION,
  FUEL_WTT,
  VEHICLE_DISTANCE,
  CABIN_CLASS,
  TREATMENT,
  WASTE_MATERIAL,
  WASTEWATER,
  GWP,
  INTENSITY,
  EEIO,
  REFRIGERANT_GWP,
  EQUIPMENT_LEAK_RATE,
  HOTEL_STAY,
  WATER: [
    { subcategory: "SUPPLY", region: "GLOBAL", gas: "CO2e", value: 0.000344, unit: "tCO2e/m3", description: "Water supply (DEFRA 2025)" },
    { subcategory: "TREATMENT", region: "GLOBAL", gas: "CO2e", value: 0.000708, unit: "tCO2e/m3", description: "Water treatment (DEFRA 2025)" },
    { subcategory: "SUPPLY", region: "UK", gas: "CO2e", value: 0.000344, unit: "tCO2e/m3", description: "Water supply UK (DEFRA 2025)" },
    { subcategory: "TREATMENT", region: "UK", gas: "CO2e", value: 0.000708, unit: "tCO2e/m3", description: "Water treatment UK (DEFRA 2025)" },
    { subcategory: "SUPPLY", region: "AU", gas: "CO2e", value: 0.000380, unit: "tCO2e/m3", description: "Water supply AU (NGA 2025 approximation)" },
    { subcategory: "TREATMENT", region: "AU", gas: "CO2e", value: 0.000750, unit: "tCO2e/m3", description: "Water treatment AU (NGA 2025 approximation)" },
  ],
  MATERIAL,
  TRANSPORT_MODE,
  BUILDING_INTENSITY,
  POSTCODE_GRID,
  NATIONAL_AVERAGE,
  TD_LOSSES: TD_FACTORS,
  FUEL_PROPERTY: [],
  UNIT_CONVERSION: [],
  INDUSTRIAL_PROCESS,
  BIOLOGICAL_TREATMENT: [],
  // Additional subcategories stored under parent categories
  // WTT is stored under FUEL_WTT
  // Vehicle WTT stored under VEHICLE_DISTANCE with WTT_ prefix
};

// ── Helper to get fallback factors ────────────────────────────
export function getFallbackFactors(
  category: EFCategory,
  subcategory?: string
): EmissionFactor[] {
  const entries = HARDCODED_FALLBACKS[category] ?? [];
  const filtered = subcategory
    ? entries.filter((e) => e.subcategory === subcategory)
    : entries;
  return filtered.map((e) => toFactor(category, e));
}

// ── Inflation indices (used across multiple engines) ──────────
export const INFLATION_INDICES: Record<number, number> = {
  2020: 1.00,
  2021: 1.03,
  2022: 1.08,
  2023: 1.12,
  2024: 1.16,
  2025: 1.20,
  2026: 1.24,
};

// ── Tax extraction divisor ────────────────────────────────────
export const TAX_DIVISOR = 1.1;

// ── Radiative forcing override ────────────────────────────────
export const RADIATIVE_FORCING_DEFAULT = 1.9;

// ── Circuity factor ───────────────────────────────────────────
export const GREAT_CIRCLE_MULTIPLIER = 1.09;

// ── Cold chain multiplier ────────────────────────────────────
export const COLD_CHAIN_MULTIPLIER = 1.25;

// ── Ride-hail deadhead multiplier ─────────────────────────────
export const RIDE_HAIL_DEADHEAD = 1.45;
