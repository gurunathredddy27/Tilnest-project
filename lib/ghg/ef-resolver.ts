import { efService } from "./ef-service";
import type { EFCategory, EmissionFactor } from "../../scripts/ef-parsers/types";

export type ResolverKey = string;

export interface ResolverResult {
  factors: EmissionFactor[];
  byKey: Record<ResolverKey, number>;
}

export interface ResolverLookup {
  category: EFCategory;
  subcategory: string;
  unit: string;
}

export interface ModuleResolverConfig {
  module: string;
  lookups: Record<string, ResolverLookup>;
}

const PURCHASED_GOODS_LOOKUPS: Record<string, ResolverLookup> = {
  "transport-road": { category: "FUEL_COMBUSTION", subcategory: "diesel_road", unit: "kgCO2e/tkm" },
  "transport-sea": { category: "FUEL_COMBUSTION", subcategory: "hfo_international_shipping", unit: "kgCO2e/tkm" },
  "transport-air": { category: "FUEL_COMBUSTION", subcategory: "jet_kerosene", unit: "kgCO2e/tkm" },
  "grid-ef": { category: "GRID_EF", subcategory: "AU_NSW", unit: "kgCO2e/kWh" },
  "eeio": { category: "EEIO", subcategory: "NAICS_31-33 Manufacturing", unit: "kgCO2e/USD" },
  "material-steel": { category: "MATERIAL", subcategory: "steel", unit: "kgCO2e/kg" },
  "material-aluminium": { category: "MATERIAL", subcategory: "aluminium", unit: "kgCO2e/kg" },
  "material-plastic": { category: "MATERIAL", subcategory: "plastic", unit: "kgCO2e/kg" },
  "material-paper": { category: "MATERIAL", subcategory: "paper", unit: "kgCO2e/kg" },
  "material-concrete": { category: "MATERIAL", subcategory: "concrete", unit: "kgCO2e/kg" },
  "material-glass": { category: "MATERIAL", subcategory: "glass", unit: "kgCO2e/kg" },
  "material-copper": { category: "MATERIAL", subcategory: "copper", unit: "kgCO2e/kg" },
  "material-zinc": { category: "MATERIAL", subcategory: "zinc", unit: "kgCO2e/kg" },
  "wtt-diesel": { category: "FUEL_WTT", subcategory: "diesel", unit: "kgCO2e/L" },
  "wtt-petrol": { category: "FUEL_WTT", subcategory: "petrol", unit: "kgCO2e/L" },
  "td-losses": { category: "TD_LOSSES", subcategory: "AU_NSW", unit: "%" },
};

const WASTE_LOOKUPS: Record<string, ResolverLookup> = {
  "transport-truck": { category: "FUEL_COMBUSTION", subcategory: "diesel_road", unit: "kgCO2e/tkm" },
  "transport-barge": { category: "FUEL_COMBUSTION", subcategory: "hfo_international_shipping", unit: "kgCO2e/tkm" },
  "landfill-methane": { category: "TREATMENT", subcategory: "landfill_methane", unit: "kgCO2e/t" },
  "incineration": { category: "TREATMENT", subcategory: "incineration", unit: "kgCO2e/t" },
  "recycling": { category: "TREATMENT", subcategory: "recycling", unit: "kgCO2e/t" },
  "composting": { category: "TREATMENT", subcategory: "composting", unit: "kgCO2e/t" },
  "anaerobic": { category: "TREATMENT", subcategory: "anaerobic_digestion", unit: "kgCO2e/t" },
  "wwt-aerobic": { category: "WASTEWATER", subcategory: "aerobic_treatment", unit: "kgCO2e/kL" },
  "wwt-anaerobic": { category: "WASTEWATER", subcategory: "anaerobic_treatment", unit: "kgCO2e/kL" },
  "wwt-methane": { category: "WASTEWATER", subcategory: "methane_emission", unit: "kgCO2e/mgCOD" },
};

const EMPLOYEE_COMMUTING_LOOKUPS: Record<string, ResolverLookup> = {
  "grid-ef": { category: "GRID_EF", subcategory: "AU_NSW", unit: "kgCO2e/kWh" },
  "car-petrol": { category: "VEHICLE_DISTANCE", subcategory: "car_petrol_average", unit: "kgCO2e/km" },
  "car-diesel": { category: "VEHICLE_DISTANCE", subcategory: "car_diesel_average", unit: "kgCO2e/km" },
  "car-hybrid": { category: "VEHICLE_DISTANCE", subcategory: "car_hybrid_average", unit: "kgCO2e/km" },
  "car-ev": { category: "VEHICLE_DISTANCE", subcategory: "car_ev_average", unit: "kgCO2e/km" },
  "bus": { category: "VEHICLE_DISTANCE", subcategory: "bus_average", unit: "kgCO2e/km" },
  "train": { category: "VEHICLE_DISTANCE", subcategory: "train_average", unit: "kgCO2e/km" },
  "motorbike": { category: "VEHICLE_DISTANCE", subcategory: "motorbike_average", unit: "kgCO2e/km" },
  "wfh-electric": { category: "GRID_EF", subcategory: "AU_NSW", unit: "kgCO2e/kWh" },
  "wfh-gas": { category: "FUEL_COMBUSTION", subcategory: "natural_gas", unit: "kgCO2e/MJ" },
};

const PROCESS_EMISSIONS_LOOKUPS: Record<string, ResolverLookup> = {
  "process-co2": { category: "INDUSTRIAL_PROCESS", subcategory: "co2_combustion", unit: "kgCO2e/unit" },
  "process-ch4": { category: "INDUSTRIAL_PROCESS", subcategory: "ch4_process", unit: "kgCO2e/unit" },
  "process-n2o": { category: "INDUSTRIAL_PROCESS", subcategory: "n2o_process", unit: "kgCO2e/unit" },
  "process-pfc": { category: "INDUSTRIAL_PROCESS", subcategory: "pfc_process", unit: "kgCO2e/unit" },
  "process-hfc": { category: "REFRIGERANT_GWP", subcategory: "hfc_mix", unit: "kgCO2e/unit" },
  "process-sf6": { category: "INDUSTRIAL_PROCESS", subcategory: "sf6_process", unit: "kgCO2e/unit" },
  "grid-ef": { category: "GRID_EF", subcategory: "AU_NSW", unit: "kgCO2e/kWh" },
};

const BUSINESS_TRAVEL_LOOKUPS: Record<string, ResolverLookup> = {
  "flight-domestic-short": { category: "VEHICLE_DISTANCE", subcategory: "flight_domestic_short", unit: "kgCO2e/pkm" },
  "flight-domestic-long": { category: "VEHICLE_DISTANCE", subcategory: "flight_domestic_long", unit: "kgCO2e/pkm" },
  "flight-international-short": { category: "VEHICLE_DISTANCE", subcategory: "flight_intl_short", unit: "kgCO2e/pkm" },
  "flight-international-long": { category: "VEHICLE_DISTANCE", subcategory: "flight_intl_long", unit: "kgCO2e/pkm" },
  "flight-premium": { category: "CABIN_CLASS", subcategory: "premium_multiplier", unit: "multiplier" },
  "car-hire": { category: "VEHICLE_DISTANCE", subcategory: "car_petrol_average", unit: "kgCO2e/km" },
  "rail": { category: "VEHICLE_DISTANCE", subcategory: "train_average", unit: "kgCO2e/pkm" },
  "hotel": { category: "HOTEL_STAY", subcategory: "average", unit: "kgCO2e/night" },
};

const ALL_RESOLVER_CONFIGS: ModuleResolverConfig[] = [
  { module: "purchased-goods", lookups: PURCHASED_GOODS_LOOKUPS },
  { module: "waste", lookups: WASTE_LOOKUPS },
  { module: "employee-commuting", lookups: EMPLOYEE_COMMUTING_LOOKUPS },
  { module: "process-emissions", lookups: PROCESS_EMISSIONS_LOOKUPS },
  { module: "business-travel", lookups: BUSINESS_TRAVEL_LOOKUPS },
];

export function getModuleConfig(module: string): ModuleResolverConfig | undefined {
  return ALL_RESOLVER_CONFIGS.find((c) => c.module === module);
}

export function getLookupForFactor(module: string, factorKey: string): ResolverLookup | undefined {
  const config = getModuleConfig(module);
  return config?.lookups[factorKey];
}

export async function resolveFactors(
  module: string,
  region?: string
): Promise<ResolverResult> {
  const config = getModuleConfig(module);
  if (!config) return { factors: [], byKey: {} };

  const byKey: Record<ResolverKey, number> = {};
  const allFactors: EmissionFactor[] = [];

  for (const [key, lookup] of Object.entries(config.lookups)) {
    try {
      const factor = await efService.getFactor({
        category: lookup.category,
        subcategory: lookup.subcategory,
        region: region ?? "AU",
      });
      if (factor) {
        byKey[key] = factor.value;
        allFactors.push(factor);
      } else {
        byKey[key] = 0;
      }
    } catch {
      byKey[key] = 0;
    }
  }

  return { factors: allFactors, byKey };
}

export async function resolveSingleFactor(
  module: string,
  factorKey: string,
  region?: string
): Promise<number> {
  const lookup = getLookupForFactor(module, factorKey);
  if (!lookup) return 0;

  try {
    const factor = await efService.getFactor({
      category: lookup.category,
      subcategory: lookup.subcategory,
      region: region ?? "AU",
    });
    return factor?.value ?? 0;
  } catch {
    return 0;
  }
}
