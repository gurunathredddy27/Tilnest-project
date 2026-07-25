import type { WaterSource } from "./types";

export const WATER_SOURCE_DESCRIPTIONS: Record<WaterSource, string> = {
  MUNICIPAL: "Water supplied by a municipal or utility provider",
  GROUNDWATER: "Water extracted from underground aquifers via borehole or well",
  SURFACE_WATER: "Water abstracted from rivers, lakes, or reservoirs",
  HARVESTED_RAINWATER: "Rainwater collected from roofs or catchment areas",
  RECYCLED_WATER: "Treated wastewater reused for non-potable applications",
};

export const DEFAULT_SUPPLY_EF = 0.00034;
export const DEFAULT_TREATMENT_EF = 0.00070;
export const DEFAULT_EEIO_WATER = 0.00025;
export const INFLATION_INDICES: Record<number, number> = {
  2020: 1.00,
  2021: 1.03,
  2022: 1.08,
  2023: 1.12,
  2024: 1.16,
  2025: 1.20,
  2026: 1.24,
};