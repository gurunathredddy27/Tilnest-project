export type ProcessSector =
  | "CEMENT_PRODUCTION"
  | "IRON_STEEL"
  | "AMMONIA_PRODUCTION"
  | "NITRIC_ACID"
  | "GLASS_MANUFACTURING";

export type GasType = "CO2" | "CH4" | "N2O";
export type ProcessTier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4";
export type RoutingDestination = "SCOPE_1";
export type MassUnit = "KG" | "TONNE";
export type GwpVersion = "AR5" | "AR6";

export type Tier1Input = {
  gasType: GasType;
  measuredMass: number;
  massUnit: MassUnit;
  gwpVersion: GwpVersion;
};

export type Tier2Input = {
  materialType: string;
  inputWeightKg: number;
  purityFraction: number;
  fractionReacted: number;
  gasType: GasType;
  hasAbatement: boolean;
  abatementEfficiency?: number;
};

export type Tier3Input = {
  productType: string;
  outputWeightKg: number;
  gasType: GasType;
  hasAbatement: boolean;
  abatementEfficiency?: number;
};

export type Tier4Input = {
  materialType: string;
  financialSpend: number;
  currency: string;
  gasType: GasType;
  hasAbatement: boolean;
  abatementEfficiency?: number;
};

export type ProcessEmissionsInput = {
  sector: ProcessSector;
  tier: ProcessTier;
  monthsActive: number;
  tier1?: Tier1Input;
  tier2?: Tier2Input;
  tier3?: Tier3Input;
  tier4?: Tier4Input;
  efOverrides?: Record<string, number>;
  efMetadata?: any;
};

export type ProcessEmissionsResult = {
  routingDestination: RoutingDestination;
  sector: ProcessSector;
  tier: ProcessTier;
  scope1CO2e: number;
  monthsActive: number;
  prorationMultiplier: number;
  hasAbatement: boolean;
  abatementEfficiency: number;
  highUncertainty: boolean;
  efMetadata?: any;
  tierBreakdown: {
    scope1CO2e: number;
    gasType: GasType;
    gwpUsed: number;
    estimatedInputWeightKg?: number;
    abatementApplied: boolean;
    effectiveAbatementEfficiency: number;
  };
  metadata: any;
};
