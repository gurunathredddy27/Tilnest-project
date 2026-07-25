import type {
  ExternalTrendType,
  ExternalTrendCurvePoint,
  TrendScopeMapping,
} from "./types";

export const TREND_CURVES: Record<ExternalTrendType, ExternalTrendCurvePoint[]> = {
  GRID_DECARBONIZATION: [
    { year: 2026, factor: 0.0 },
    { year: 2030, factor: 0.3 },
    { year: 2040, factor: 0.7 },
    { year: 2050, factor: 0.9 },
  ],
  FLEET_EV_PENETRATION: [
    { year: 2026, factor: 0.0 },
    { year: 2030, factor: 0.3 },
    { year: 2040, factor: 0.6 },
    { year: 2050, factor: 0.8 },
  ],
  SUPPLY_CHAIN_MATURATION: [
    { year: 2026, factor: 0.0 },
    { year: 2030, factor: 0.1 },
    { year: 2040, factor: 0.25 },
    { year: 2050, factor: 0.4 },
  ],
};

export const TREND_SCOPE_MAPPING: TrendScopeMapping[] = [
  {
    type: "GRID_DECARBONIZATION",
    affectedScopes: ["scope2"],
  },
  {
    type: "FLEET_EV_PENETRATION",
    affectedScopes: ["scope1", "scope3"],
  },
  {
    type: "SUPPLY_CHAIN_MATURATION",
    affectedScopes: ["scope3"],
  },
];

export const TREND_LABELS: Record<ExternalTrendType, string> = {
  GRID_DECARBONIZATION: "Grid Decarbonization",
  FLEET_EV_PENETRATION: "Fleet EV Penetration",
  SUPPLY_CHAIN_MATURATION: "Supply Chain Maturation",
};

export const TREND_DESCRIPTIONS: Record<ExternalTrendType, string> = {
  GRID_DECARBONIZATION:
    "Tracks the reduction in grid emission factors as renewable energy capacity increases over time.",
  FLEET_EV_PENETRATION:
    "Models the transition from internal combustion engines to electric vehicles across the transport sector.",
  SUPPLY_CHAIN_MATURATION:
    "Estimates emission reductions as suppliers adopt science-based targets and decarbonize their operations.",
};

export const TREND_COLORS: Record<
  ExternalTrendType,
  { bg: string; text: string; border: string; fill: string }
> = {
  GRID_DECARBONIZATION: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    fill: "#3B82F6",
  },
  FLEET_EV_PENETRATION: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    fill: "#10B981",
  },
  SUPPLY_CHAIN_MATURATION: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    fill: "#F59E0B",
  },
};
