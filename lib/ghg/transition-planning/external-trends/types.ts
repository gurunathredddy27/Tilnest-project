export type ExternalTrendType =
  | "GRID_DECARBONIZATION"
  | "FLEET_EV_PENETRATION"
  | "SUPPLY_CHAIN_MATURATION";

export type ExternalTrendConfig = {
  type: ExternalTrendType;
  enabled: boolean;
  intensity: number;
  customNote: string;
};

export type ExternalTrendCurvePoint = {
  year: number;
  factor: number;
};

export type ExternalTrendResult = {
  year: number;
  byType: Record<ExternalTrendType, number>;
  totalReduction: number;
};

export type TrendScopeMapping = {
  type: ExternalTrendType;
  affectedScopes: ("scope1" | "scope2" | "scope3")[];
};
