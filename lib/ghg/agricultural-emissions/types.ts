export type AnimalType = "DAIRY_CATTLE" | "BEEF_CATTLE" | "SHEEP" | "GOATS" | "SWINE" | "POULTRY";
export type ManureSystem = "PASTURE" | "LAGOON" | "DRY_LOT" | "DIGESTER" | "LIQUID_SLURRY" | "DAILY_SPREAD" | "POULTRY_MANURE";
export type AmendmentType = "SYNTHETIC_NITROGEN" | "ORGANIC_MANURE" | "LIMESTONE" | "DOLOMITE" | "UREA";
export type ClimateRegion = "TEMPERATE" | "TROPICAL";
export type LandUseType = "CROPLAND" | "PASTURE" | "RICE" | "FALLOW";
export type AgriculturalTier = "TIER_1" | "TIER_2_LIVESTOCK" | "TIER_2_CROP" | "TIER_3" | "TIER_4";
export type Tier4Category = "LIVESTOCK" | "FERTILIZER";
export type RoutingDestination = "SCOPE_1";

export type Tier1Input = {
  activityDate: string;
  measuredCO2e: number;
  evidenceUrl: string;
};

export type Tier2LivestockInput = {
  animalType: AnimalType;
  headCount: number;
  climateRegion: ClimateRegion;
  manureSystem: ManureSystem;
};

export type Tier2CropInput = {
  amendmentType: AmendmentType;
  appliedMassKg: number;
  nitrogenFraction?: number;
};

export type Tier3Input = {
  landUseType: LandUseType;
  hectares: number;
  climateRegion: ClimateRegion;
};

export type Tier4Input = {
  spendAmount: number;
  currency: string;
  category: Tier4Category;
  animalType?: AnimalType;
  amendmentType?: AmendmentType;
  climateRegion?: ClimateRegion;
  manureSystem?: ManureSystem;
};

export type AgriculturalInput = {
  label: string;
  financialYear: string;
  tier: AgriculturalTier;
  monthsActive: number;
  efOverrides?: Record<string, number>;
  tier1?: Tier1Input;
  tier2Livestock?: Tier2LivestockInput;
  tier2Crop?: Tier2CropInput;
  tier3?: Tier3Input;
  tier4?: Tier4Input;
};

export type Tier1Result = {
  scope1CO2e: number;
  metadata: any;
};

export type Tier2LivestockResult = {
  scope1CO2e: number;
  entericCO2e: number;
  manureCO2e: number;
  entericCh4Kg: number;
  manureCh4Kg: number;
  gwpUsed: number;
  metadata: any;
};

export type Tier2CropResult = {
  scope1CO2e: number;
  pathway: "NITROGEN_N2O" | "CARBON_CO2";
  gasType: "N2O" | "CO2";
  gwpUsed: number;
  metadata: any;
};

export type Tier3Result = {
  scope1CO2e: number;
  landFactor: number;
  metadata: any;
};

export type Tier4Result = {
  scope1CO2e: number;
  estimatedHeadCount?: number;
  estimatedMassKg?: number;
  highUncertainty: boolean;
  metadata: any;
};

export type AgriculturalResult = {
  routingDestination: RoutingDestination;
  tier: AgriculturalTier;
  scope1CO2e: number;
  monthsActive: number;
  prorationMultiplier: number;
  highUncertainty: boolean;
  tierBreakdown: any;
  metadata: any;
};
