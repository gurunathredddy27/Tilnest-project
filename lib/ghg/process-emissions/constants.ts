import type { GasType, GwpVersion } from "./types";

export const PROCESS_SECTOR_LABELS: Record<string, string> = {
  CEMENT_PRODUCTION: "Cement Production",
  IRON_STEEL: "Iron & Steel",
  AMMONIA_PRODUCTION: "Ammonia Production",
  NITRIC_ACID: "Nitric Acid",
  GLASS_MANUFACTURING: "Glass Manufacturing",
};

export const GWP: Record<GasType, number> = {
  CO2: 1,
  CH4: 28,
  N2O: 265,
};

export const GWP_AR6: Record<GasType, number> = {
  CO2: 1,
  CH4: 27,
  N2O: 273,
};

export function getGwp(gasType: GasType, version: GwpVersion): number {
  return version === "AR6" ? GWP_AR6[gasType] : GWP[gasType];
}

export const MOLECULAR_WEIGHT_RATIO: Record<GasType, number> = {
  CO2: 44 / 12,
  CH4: 16 / 12,
  N2O: 44 / 28,
};

export const INDUSTRY_FACTOR: Record<string, number> = {
  CEMENT_PRODUCTION: 0.525,
  IRON_STEEL: 1.85,
  AMMONIA_PRODUCTION: 1.6,
  NITRIC_ACID: 0.3,
  GLASS_MANUFACTURING: 0.21,
};

export const AVERAGE_MARKET_PRICE_PER_TONNE: Record<string, number> = {
  LIMESTONE: 50,
  IRON_ORE: 100,
  NATURAL_GAS: 200,
  AMMONIA: 300,
  SODA_ASH: 200,
  CEMENT: 80,
  STEEL: 500,
};
