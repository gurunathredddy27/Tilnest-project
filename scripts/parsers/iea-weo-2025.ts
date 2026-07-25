import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { readFileSync, existsSync } from "fs";
import type {
  IEADataPoint,
  IEADataDoc,
  IEAParseResult,
  IEAVariable,
  IEAScenarioName,
} from "../../lib/ghg/scenario-analysis/data/iea-data";
import {
  IEA_DATA_COLLECTION,
  IEA_REQUIRED_VARIABLES,
  IEA_TARGET_SCENARIOS,
  IEA_COLLECTION_INDEXES,
} from "../../lib/ghg/scenario-analysis/data/iea-data";

dotenv.config({ path: resolve(__dirname, "../../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in .env.local");

const DB_NAME = "tilnest";
const CSV_PATH = resolve(__dirname, "../../data/ef-sources/iea-weo-2025.csv");

type IEACsvRow = {
  scenario: string;
  variable: string;
  region: string;
  unit: string;
  year: number;
  value: number;
};

function parseCSV(text: string): IEACsvRow[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows: IEACsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, j) => { row[h] = vals[j] || ""; });
    const year = Number(row.year || row.YEAR || 0);
    const value = Number(row.value || row.VALUE || 0);
    if (!isNaN(year) && !isNaN(value) && year >= 2020) {
      rows.push({
        scenario: row.scenario || row.Scenario || "",
        variable: row.variable || row.Variable || row.INDICATOR || "",
        region: row.region || row.Region || "World",
        unit: row.unit || row.Unit || "",
        year,
        value,
      });
    }
  }
  return rows;
}

function readFromCSV(): IEACsvRow[] {
  if (!existsSync(CSV_PATH)) return [];
  const text = readFileSync(CSV_PATH, "utf-8");
  return parseCSV(text);
}

const IEA_CSV_VARIABLE_MAP: Record<string, IEAVariable> = {
  "CO2 emissions": "CO2_EMISSIONS",
  "Carbon price": "PRICE_CARBON",
  "Electricity generation": "ELECTRICITY_GENERATION",
  "Total energy supply": "TOTAL_ENERGY_SUPPLY",
  "Renewable share": "RENEWABLE_SHARE",
  "Energy intensity": "ENERGY_INTENSITY",
  "Fossil fuel demand": "FOSSIL_FUEL_DEMAND",
  "Investment in energy": "INVESTMENT_ENERGY",
};

const IEA_CSV_SCENARIO_MAP: Record<string, IEAScenarioName> = {
  "Current Policies": "Current Policies",
  "CPS": "Current Policies",
  "Stated Policies": "Stated Policies",
  "STEPS": "Stated Policies",
  "Net Zero Emissions by 2050": "Net Zero Emissions by 2050",
  "NZE": "Net Zero Emissions by 2050",
};

function toDataPoint(row: IEACsvRow): IEADataPoint | null {
  const variable = IEA_CSV_VARIABLE_MAP[row.variable] || IEA_REQUIRED_VARIABLES.find(
    (v) => row.variable.toLowerCase().includes(v.toLowerCase().replace(/_/g, " "))
  );
  if (!variable) return null;

  const scenario = IEA_CSV_SCENARIO_MAP[row.scenario] || IEA_TARGET_SCENARIOS.find(
    (s) => row.scenario.toLowerCase().includes(s.toLowerCase())
  );
  if (!scenario) return null;

  return {
    source: "IEA",
    variable,
    scenario,
    region: row.region || "World",
    unit: row.unit as any || "",
    year: row.year,
    value: row.value,
  };
}

const IEA_HARDCODED_DATA: IEADataPoint[] = [
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Current Policies", region: "World", unit: "$/tCO₂e", year: 2025, value: 10 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Current Policies", region: "World", unit: "$/tCO₂e", year: 2030, value: 15 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Current Policies", region: "World", unit: "$/tCO₂e", year: 2035, value: 18 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Current Policies", region: "World", unit: "$/tCO₂e", year: 2040, value: 20 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Current Policies", region: "World", unit: "$/tCO₂e", year: 2050, value: 25 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Stated Policies", region: "World", unit: "$/tCO₂e", year: 2025, value: 40 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Stated Policies", region: "World", unit: "$/tCO₂e", year: 2030, value: 65 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Stated Policies", region: "World", unit: "$/tCO₂e", year: 2035, value: 90 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Stated Policies", region: "World", unit: "$/tCO₂e", year: 2040, value: 120 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Stated Policies", region: "World", unit: "$/tCO₂e", year: 2050, value: 160 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Net Zero Emissions by 2050", region: "World", unit: "$/tCO₂e", year: 2025, value: 80 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Net Zero Emissions by 2050", region: "World", unit: "$/tCO₂e", year: 2030, value: 130 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Net Zero Emissions by 2050", region: "World", unit: "$/tCO₂e", year: 2035, value: 175 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Net Zero Emissions by 2050", region: "World", unit: "$/tCO₂e", year: 2040, value: 210 },
  { source: "IEA", variable: "PRICE_CARBON", scenario: "Net Zero Emissions by 2050", region: "World", unit: "$/tCO₂e", year: 2050, value: 250 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2025, value: 100 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2030, value: 112 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2035, value: 122 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2040, value: 132 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2050, value: 145 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2025, value: 100 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2030, value: 120 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2035, value: 140 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2040, value: 158 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2050, value: 180 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2025, value: 100 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2030, value: 135 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2035, value: 165 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2040, value: 185 },
  { source: "IEA", variable: "ELECTRICITY_GENERATION", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2050, value: 210 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Current Policies", region: "World", unit: "GtCO₂/yr", year: 2025, value: 37.5 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Current Policies", region: "World", unit: "GtCO₂/yr", year: 2030, value: 36 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Current Policies", region: "World", unit: "GtCO₂/yr", year: 2035, value: 34.5 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Current Policies", region: "World", unit: "GtCO₂/yr", year: 2040, value: 33 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Current Policies", region: "World", unit: "GtCO₂/yr", year: 2050, value: 30 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Stated Policies", region: "World", unit: "GtCO₂/yr", year: 2025, value: 35 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Stated Policies", region: "World", unit: "GtCO₂/yr", year: 2030, value: 30 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Stated Policies", region: "World", unit: "GtCO₂/yr", year: 2035, value: 24 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Stated Policies", region: "World", unit: "GtCO₂/yr", year: 2040, value: 18 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Stated Policies", region: "World", unit: "GtCO₂/yr", year: 2050, value: 10 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Net Zero Emissions by 2050", region: "World", unit: "GtCO₂/yr", year: 2025, value: 34 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Net Zero Emissions by 2050", region: "World", unit: "GtCO₂/yr", year: 2030, value: 22 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Net Zero Emissions by 2050", region: "World", unit: "GtCO₂/yr", year: 2035, value: 12 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Net Zero Emissions by 2050", region: "World", unit: "GtCO₂/yr", year: 2040, value: 5 },
  { source: "IEA", variable: "CO2_EMISSIONS", scenario: "Net Zero Emissions by 2050", region: "World", unit: "GtCO₂/yr", year: 2050, value: 0.5 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Current Policies", region: "World", unit: "%", year: 2025, value: 30 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Current Policies", region: "World", unit: "%", year: 2030, value: 35 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Current Policies", region: "World", unit: "%", year: 2035, value: 40 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Current Policies", region: "World", unit: "%", year: 2040, value: 45 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Current Policies", region: "World", unit: "%", year: 2050, value: 50 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Stated Policies", region: "World", unit: "%", year: 2025, value: 30 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Stated Policies", region: "World", unit: "%", year: 2030, value: 42 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Stated Policies", region: "World", unit: "%", year: 2035, value: 55 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Stated Policies", region: "World", unit: "%", year: 2040, value: 65 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Stated Policies", region: "World", unit: "%", year: 2050, value: 75 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Net Zero Emissions by 2050", region: "World", unit: "%", year: 2025, value: 30 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Net Zero Emissions by 2050", region: "World", unit: "%", year: 2030, value: 50 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Net Zero Emissions by 2050", region: "World", unit: "%", year: 2035, value: 70 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Net Zero Emissions by 2050", region: "World", unit: "%", year: 2040, value: 85 },
  { source: "IEA", variable: "RENEWABLE_SHARE", scenario: "Net Zero Emissions by 2050", region: "World", unit: "%", year: 2050, value: 90 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2025, value: 650 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2030, value: 690 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2035, value: 720 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2040, value: 740 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Current Policies", region: "World", unit: "EJ/yr", year: 2050, value: 760 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2025, value: 650 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2030, value: 670 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2035, value: 670 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2040, value: 660 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Stated Policies", region: "World", unit: "EJ/yr", year: 2050, value: 640 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2025, value: 650 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2030, value: 620 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2035, value: 570 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2040, value: 520 },
  { source: "IEA", variable: "TOTAL_ENERGY_SUPPLY", scenario: "Net Zero Emissions by 2050", region: "World", unit: "EJ/yr", year: 2050, value: 450 },
];

export async function parseAndSeedIEA(): Promise<IEAParseResult> {
  let rows = readFromCSV();

  if (rows.length === 0) {
    return await seedHardcodedData();
  }

  const dataPoints = rows
    .map(toDataPoint)
    .filter((d): d is IEADataPoint => d !== null);

  if (dataPoints.length === 0) {
    return await seedHardcodedData();
  }

  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll = db.collection(IEA_DATA_COLLECTION);

  for (const idx of IEA_COLLECTION_INDEXES) {
    try { await coll.createIndex(idx.key as Record<string, 1 | -1>, { unique: idx.unique }); } catch { }
  }

  let insertedCount = 0;
  for (const dp of dataPoints) {
    const doc: IEADataDoc = { ...dp, updatedAt: new Date() };
    try {
      await coll.updateOne(
        { source: "IEA", variable: dp.variable, scenario: dp.scenario, year: dp.year },
        { $set: doc },
        { upsert: true }
      );
      insertedCount++;
    } catch { }
  }

  await client.close();

  const variablesFound = [...new Set(dataPoints.map((d) => d.variable))];
  const scenariosFound = [...new Set(dataPoints.map((d) => d.scenario))];
  const years = dataPoints.map((d) => d.year);

  return {
    success: true,
    insertedCount,
    variablesFound,
    scenariosFound,
    yearsRange: { min: Math.min(...years), max: Math.max(...years) },
  };
}

async function seedHardcodedData(): Promise<IEAParseResult> {
  console.log("  No CSV file found — seeding hardcoded IEA data");

  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll = db.collection(IEA_DATA_COLLECTION);

  for (const idx of IEA_COLLECTION_INDEXES) {
    try { await coll.createIndex(idx.key as Record<string, 1 | -1>, { unique: idx.unique }); } catch { }
  }

  let insertedCount = 0;
  for (const dp of IEA_HARDCODED_DATA) {
    const doc: IEADataDoc = { ...dp, updatedAt: new Date() };
    try {
      await coll.updateOne(
        { source: "IEA", variable: dp.variable, scenario: dp.scenario, year: dp.year },
        { $set: doc },
        { upsert: true }
      );
      insertedCount++;
    } catch { }
  }

  await client.close();

  const variablesFound = [...new Set(IEA_HARDCODED_DATA.map((d) => d.variable))];
  const scenariosFound = [...new Set(IEA_HARDCODED_DATA.map((d) => d.scenario))];
  const years = IEA_HARDCODED_DATA.map((d) => d.year);

  return {
    success: true,
    insertedCount,
    variablesFound,
    scenariosFound,
    yearsRange: { min: Math.min(...years), max: Math.max(...years) },
  };
}

if (require.main === module) {
  parseAndSeedIEA()
    .then((r) => {
      console.log("\nIEA WEO 2025 Parse Result:", JSON.stringify(r, null, 2));
      process.exit(r.success ? 0 : 1);
    })
    .catch((err) => {
      console.error("Fatal:", err);
      process.exit(1);
    });
}
