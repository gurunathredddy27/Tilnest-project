export const IEA_DATA_COLLECTION = "scenario_iea_data";

export type IEAVariable =
  | "PRICE_CARBON"
  | "ELECTRICITY_GENERATION"
  | "TOTAL_ENERGY_SUPPLY"
  | "CO2_EMISSIONS"
  | "RENEWABLE_SHARE"
  | "ENERGY_INTENSITY"
  | "FOSSIL_FUEL_DEMAND"
  | "INVESTMENT_ENERGY";

export type IEAScenarioName =
  | "Current Policies"
  | "Stated Policies"
  | "Net Zero Emissions by 2050";

export type IEAUnit =
  | "$/tCO₂e"
  | "EJ/yr"
  | "GtCO₂/yr"
  | "%"
  | "MJ/USD"
  | "Mtoe/yr"
  | "billion USD/yr";

export type IEADataPoint = {
  source: "IEA";
  variable: IEAVariable;
  scenario: IEAScenarioName;
  region: string;
  unit: IEAUnit;
  year: number;
  value: number;
};

export type IEADataDoc = IEADataPoint & {
  _id?: string;
  updatedAt: Date;
};

export type IEAParseResult = {
  success: boolean;
  insertedCount: number;
  variablesFound: IEAVariable[];
  scenariosFound: IEAScenarioName[];
  yearsRange: { min: number; max: number };
  error?: string;
};

export const IEA_REQUIRED_VARIABLES: IEAVariable[] = [
  "PRICE_CARBON",
  "ELECTRICITY_GENERATION",
  "CO2_EMISSIONS",
  "TOTAL_ENERGY_SUPPLY",
  "RENEWABLE_SHARE",
];

export const IEA_TARGET_SCENARIOS: IEAScenarioName[] = [
  "Current Policies",
  "Stated Policies",
  "Net Zero Emissions by 2050",
];

export const IEA_COLLECTION_INDEXES = [
  { key: { source: 1, variable: 1, scenario: 1, year: 1 }, unique: true },
  { key: { scenario: 1, year: 1 } },
  { key: { variable: 1, scenario: 1 } },
];

export const IEA_NGFS_SCENARIO_MAP: Record<string, IEAScenarioName> = {
  NGFS_CURRENT_POLICIES: "Current Policies",
  NGFS_NDCS: "Stated Policies",
  NGFS_NET_ZERO_2050: "Net Zero Emissions by 2050",
  NGFS_DELAYED_TRANSITION: "Stated Policies",
  NGFS_BELOW_2C: "Net Zero Emissions by 2050",
};

export const IEA_SCENARIO_NGFS_MAP: Record<string, string> = {
  "Current Policies": "NGFS_CURRENT_POLICIES",
  "Stated Policies": "NGFS_NDCS",
  "Net Zero Emissions by 2050": "NGFS_NET_ZERO_2050",
};
