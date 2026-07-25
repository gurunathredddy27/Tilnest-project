import type { AnimalType, ClimateRegion, ManureSystem, AmendmentType, LandUseType } from "./types";

export const GWP_CH4 = 28;
export const GWP_N2O = 265;
export const N2O_MWR = 44 / 28;

export const ANIMAL_LABELS: Record<AnimalType, string> = {
  DAIRY_CATTLE: "Dairy Cattle",
  BEEF_CATTLE: "Beef Cattle",
  SHEEP: "Sheep",
  GOATS: "Goats",
  SWINE: "Swine",
  POULTRY: "Poultry",
};

export const MANURE_SYSTEM_LABELS: Record<ManureSystem, string> = {
  PASTURE: "Pasture / Range",
  LAGOON: "Anaerobic Lagoon",
  DRY_LOT: "Dry Lot",
  DIGESTER: "Anaerobic Digester",
  LIQUID_SLURRY: "Liquid Slurry",
  DAILY_SPREAD: "Daily Spread",
  POULTRY_MANURE: "Poultry Manure with Litter",
};

export const AMENDMENT_LABELS: Record<AmendmentType, string> = {
  SYNTHETIC_NITROGEN: "Synthetic Nitrogen Fertilizer",
  ORGANIC_MANURE: "Organic Manure",
  LIMESTONE: "Limestone (CaCO₃)",
  DOLOMITE: "Dolomite (CaMg(CO₃)₂)",
  UREA: "Urea (CH₄N₂O)",
};

export const LAND_USE_LABELS: Record<LandUseType, string> = {
  CROPLAND: "Cropland",
  PASTURE: "Pasture / Grazing",
  RICE: "Rice Paddy",
  FALLOW: "Fallow / Set-Aside",
};

export const ENTERIC_FACTOR: Record<AnimalType, Record<ClimateRegion, number>> = {
  DAIRY_CATTLE: { TEMPERATE: 128, TROPICAL: 86 },
  BEEF_CATTLE: { TEMPERATE: 53, TROPICAL: 35 },
  SHEEP: { TEMPERATE: 8, TROPICAL: 5 },
  GOATS: { TEMPERATE: 5, TROPICAL: 5 },
  SWINE: { TEMPERATE: 1.5, TROPICAL: 1.5 },
  POULTRY: { TEMPERATE: 0, TROPICAL: 0 },
};

export const MANURE_FACTOR: Record<ManureSystem, Record<AnimalType, number>> = {
  PASTURE: { DAIRY_CATTLE: 1, BEEF_CATTLE: 1, SHEEP: 0.1, GOATS: 0.1, SWINE: 0, POULTRY: 0 },
  LAGOON: { DAIRY_CATTLE: 28, BEEF_CATTLE: 18, SHEEP: 0, GOATS: 0, SWINE: 7, POULTRY: 0 },
  DRY_LOT: { DAIRY_CATTLE: 2, BEEF_CATTLE: 2, SHEEP: 0.2, GOATS: 0.2, SWINE: 0.5, POULTRY: 0 },
  DIGESTER: { DAIRY_CATTLE: 0.5, BEEF_CATTLE: 0.5, SHEEP: 0, GOATS: 0, SWINE: 0.2, POULTRY: 0 },
  LIQUID_SLURRY: { DAIRY_CATTLE: 14, BEEF_CATTLE: 9, SHEEP: 0, GOATS: 0, SWINE: 4, POULTRY: 0 },
  DAILY_SPREAD: { DAIRY_CATTLE: 3, BEEF_CATTLE: 2, SHEEP: 0.1, GOATS: 0.1, SWINE: 0.5, POULTRY: 0 },
  POULTRY_MANURE: { DAIRY_CATTLE: 0, BEEF_CATTLE: 0, SHEEP: 0, GOATS: 0, SWINE: 0, POULTRY: 0.2 },
};

export const NITROGEN_EF = {
  DIRECT: 0.01,
  VOLATILIZATION_FRACTION: 0.1,
  VOLATILIZATION_EF: 0.001,
  LEACHING_EF: 0.0075,
};

export const CARBON_CONVERSION_FACTOR: Record<string, number> = {
  LIMESTONE: 0.44,
  DOLOMITE: 0.477,
  UREA: 0.734,
};

export const LAND_FACTOR: Record<LandUseType, Record<ClimateRegion, number>> = {
  CROPLAND: { TEMPERATE: 2.5, TROPICAL: 1.8 },
  PASTURE: { TEMPERATE: 1.2, TROPICAL: 0.8 },
  RICE: { TEMPERATE: 3.8, TROPICAL: 3.2 },
  FALLOW: { TEMPERATE: 0.3, TROPICAL: 0.2 },
};

export const MARKET_PRICE_LIVESTOCK: Record<AnimalType, number> = {
  DAIRY_CATTLE: 1500,
  BEEF_CATTLE: 1200,
  SHEEP: 200,
  GOATS: 150,
  SWINE: 200,
  POULTRY: 15,
};

export const MARKET_PRICE_FERTILIZER: Record<AmendmentType, number> = {
  SYNTHETIC_NITROGEN: 800,
  ORGANIC_MANURE: 50,
  LIMESTONE: 100,
  DOLOMITE: 120,
  UREA: 500,
};

export const TIER_LABELS: Record<string, string> = {
  TIER_1: "Tier 1 — Farm-Specific Model",
  TIER_2_LIVESTOCK: "Tier 2 — Livestock Inventory",
  TIER_2_CROP: "Tier 2 — Crop & Soil Inventory",
  TIER_3: "Tier 3 — Land-Area Based",
  TIER_4: "Tier 4 — Spend-Based",
};

export const TIER_DESCRIPTIONS: Record<string, string> = {
  TIER_1: "We used a specific carbon-modeling tool or sensor to get exact facility numbers.",
  TIER_2_LIVESTOCK: "We know the exact animal counts, ages, weights, and how their manure is managed.",
  TIER_2_CROP: "We know the exact mass and nitrogen content of fertilizers or lime applied to our soil.",
  TIER_3: "We know the hectares of land and the general use.",
  TIER_4: "We only know how much we spent on livestock or agricultural chemicals.",
};
