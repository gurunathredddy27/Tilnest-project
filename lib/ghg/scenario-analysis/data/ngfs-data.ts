export const NGFS_DATA_COLLECTION = "scenario_ngfs_data";

export type NGFSVariable =
  | "Price|Carbon"
  | "Secondary Energy|Electricity"
  | "Secondary Energy|Gases"
  | "Secondary Energy|Liquids"
  | "GDP|PPP"
  | "Price|Energy"
  | "Land Use|Agriculture"
  | "Investment|Energy Supply"
  | "Investment|Energy Efficiency"
  | "Emissions|CO2";

export type NGFSDataSource = "IIASA" | "NGFS";

export type NGFSScenarioName =
  | "Net Zero 2050"
  | "Below 2°C"
  | "Delayed Transition"
  | "Nationally Determined Contributions"
  | "Current Policies";

export type NGFSScenarioDataPoint = {
  source: NGFSDataSource;
  variable: NGFSVariable;
  scenario: NGFSScenarioName;
  region: string;
  unit: string;
  year: number;
  value: number;
};

export type NGFSScenarioDataDoc = {
  _id?: string;
  source: NGFSDataSource;
  variable: NGFSVariable;
  scenario: NGFSScenarioName;
  region: string;
  unit: string;
  year: number;
  value: number;
  updatedAt: Date;
};

export type NGFSParseResult = {
  success: boolean;
  insertedCount: number;
  variablesFound: string[];
  scenariosFound: string[];
  yearsRange: { min: number; max: number };
  error?: string;
};

export const NGFS_REQUIRED_VARIABLES: NGFSVariable[] = [
  "Price|Carbon",
  "Secondary Energy|Electricity",
  "GDP|PPP",
  "Price|Energy",
];

export const NGFS_TARGET_SCENARIOS: NGFSScenarioName[] = [
  "Net Zero 2050",
  "Delayed Transition",
  "Current Policies",
];

export const NGFS_COLLECTION_INDEXES = [
  { key: { source: 1, variable: 1, scenario: 1, year: 1 }, unique: true },
  { key: { scenario: 1, year: 1 } },
  { key: { variable: 1, scenario: 1 } },
];
