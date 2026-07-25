export const AEMO_DATA_COLLECTION = "scenario_aemo_data";

export type AEMODataset =
  | "ISP_INPUTS_ASSUMPTIONS"
  | "GENERATION_STORAGE_OUTLOOK"
  | "DEMAND_TRACES"
  | "REZ_BOUNDARIES"
  | "FUEL_PRICE"
  | "CARBON_PRICE"
  | "EMISSION_FACTORS";

export type AEMORegion =
  | "NSW"
  | "VIC"
  | "QLD"
  | "SA"
  | "WA"
  | "TAS"
  | "NT"
  | "MEL"
  | "CNSW"
  | "TAS"
  | "NQ"
  | "SQ"
  | "SWQ"
  | "CANBERRA"
  | "NATIONAL";

export type AEMODataPoint = {
  dataset: AEMODataset;
  region: AEMORegion;
  year: number;
  variable: string;
  value: number;
  unit: string;
  scenario?: string;
};

export type AEMOGeoFeature = {
  type: "Feature";
  properties: {
    rezoneId?: string;
    rezoneLabel?: string;
    region: string;
    capacityMw?: number;
  };
  geometry: {
    type: string;
    coordinates: number[][][];
  };
};

export type AEMODataDoc = {
  _id?: string;
  dataset: AEMODataset;
  region: AEMORegion;
  year: number;
  variable: string;
  value: number;
  unit: string;
  scenario?: string;
  geoJSON?: AEMOGeoFeature;
  updatedAt: Date;
};

export type AEMOParseResult = {
  success: boolean;
  insertedCount: number;
  datasetsFound: string[];
  regionsFound: string[];
  yearsRange: { min: number; max: number };
  error?: string;
};

export const AEMO_TARGET_DATASETS: AEMODataset[] = [
  "ISP_INPUTS_ASSUMPTIONS",
  "GENERATION_STORAGE_OUTLOOK",
  "DEMAND_TRACES",
  "REZ_BOUNDARIES",
];

export const AEMO_PRIMARY_REGIONS: AEMORegion[] = [
  "NSW", "VIC", "QLD", "SA", "WA", "TAS", "NT",
];

export const AEMO_COLLECTION_INDEXES = [
  { key: { dataset: 1, region: 1, year: 1, variable: 1 }, unique: true },
  { key: { dataset: 1, year: 1 } },
  { key: { region: 1, year: 1 } },
];
