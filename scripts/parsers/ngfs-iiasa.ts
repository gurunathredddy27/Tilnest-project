import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { readFileSync, existsSync } from "fs";
import type {
  NGFSScenarioDataPoint,
  NGFSScenarioDataDoc,
  NGFSParseResult,
  NGFSVariable,
  NGFSScenarioName,
} from "../../lib/ghg/scenario-analysis/data/ngfs-data";
import {
  NGFS_DATA_COLLECTION,
  NGFS_REQUIRED_VARIABLES,
  NGFS_TARGET_SCENARIOS,
  NGFS_COLLECTION_INDEXES,
} from "../../lib/ghg/scenario-analysis/data/ngfs-data";

dotenv.config({ path: resolve(__dirname, "../../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in .env.local");

const DB_NAME = "tilnest";
const CSV_PATH = resolve(__dirname, "../../data/ef-sources/ngfs-iiasa.csv");

const IIASA_API_URL = "https://data.ene.iiasa.ac.at/api/ngfs/v1/timeseries";

type IiasaRow = {
  model: string;
  scenario: string;
  region: string;
  variable: string;
  unit: string;
  year: number;
  value: number;
};

function parseCSV(text: string): IiasaRow[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows: IiasaRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, j) => { row[h] = vals[j] || ""; });
    const year = Number(row.year);
    const value = Number(row.value);
    if (!isNaN(year) && !isNaN(value)) {
      rows.push({
        model: row.model || "",
        scenario: row.scenario || "",
        region: row.region || "World",
        variable: row.variable || "",
        unit: row.unit || "",
        year,
        value,
      });
    }
  }
  return rows;
}

async function fetchFromIIASA(): Promise<IiasaRow[]> {
  const params = new URLSearchParams({
    project: "ngfs",
    variable: NGFS_REQUIRED_VARIABLES.join(","),
    scenario: NGFS_TARGET_SCENARIOS.join(","),
    region: "World",
    format: "csv",
  });
  const res = await fetch(`${IIASA_API_URL}?${params}`, {
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`IIASA API returned ${res.status}`);
  const text = await res.text();
  return parseCSV(text);
}

function readFromCSV(): IiasaRow[] {
  if (!existsSync(CSV_PATH)) return [];
  const text = readFileSync(CSV_PATH, "utf-8");
  return parseCSV(text);
}

function toDataPoint(row: IiasaRow): NGFSScenarioDataPoint | null {
  const normalizedVariable = row.variable.toLowerCase().replace(/\|/g, " ");
  const variable = NGFS_REQUIRED_VARIABLES.find((v) =>
    normalizedVariable.includes(v.toLowerCase().replace("|", " "))
  );
  if (!variable) return null;

  const scenario = NGFS_TARGET_SCENARIOS.find((s) =>
    row.scenario.toLowerCase().includes(s.toLowerCase())
  );
  if (!scenario) return null;

  return {
    source: "NGFS",
    variable: variable as NGFSVariable,
    scenario: scenario as NGFSScenarioName,
    region: row.region || "World",
    unit: row.unit || "",
    year: row.year,
    value: row.value,
  };
}

export async function parseAndSeedNGFS(): Promise<NGFSParseResult> {
  let rows: IiasaRow[] = [];

  try {
    console.log("  Fetching from IIASA API...");
    rows = await fetchFromIIASA();
    console.log(`  Fetched ${rows.length} rows from IIASA API`);
  } catch (err) {
    console.log(`  IIASA API unavailable (${err instanceof Error ? err.message : String(err)})`);
    rows = readFromCSV();
    console.log(`  Read ${rows.length} rows from local CSV`);
  }

  if (rows.length === 0) {
    return {
      success: false,
      insertedCount: 0,
      variablesFound: [],
      scenariosFound: [],
      yearsRange: { min: 0, max: 0 },
      error: "No data available from API or local CSV",
    };
  }

  const dataPoints = rows
    .map(toDataPoint)
    .filter((d): d is NGFSScenarioDataPoint => d !== null);

  if (dataPoints.length === 0) {
    return {
      success: false,
      insertedCount: 0,
      variablesFound: [],
      scenariosFound: [],
      yearsRange: { min: 0, max: 0 },
      error: "No matching variables/scenarios found in data",
    };
  }

  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll = db.collection(NGFS_DATA_COLLECTION);

  for (const idx of NGFS_COLLECTION_INDEXES) {
    try { await coll.createIndex(idx.key as Record<string, 1 | -1>, { unique: idx.unique }); } catch { /* ignore */ }
  }

  let insertedCount = 0;
  for (const dp of dataPoints) {
    const doc: NGFSScenarioDataDoc = {
      ...dp,
      updatedAt: new Date(),
    };
    try {
      await coll.updateOne(
        { source: "NGFS", variable: dp.variable, scenario: dp.scenario, year: dp.year },
        { $set: doc },
        { upsert: true }
      );
      insertedCount++;
    } catch { /* duplicate — skip */ }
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

if (require.main === module) {
  parseAndSeedNGFS()
    .then((r) => {
      console.log("\nNGFS Parse Result:", JSON.stringify(r, null, 2));
      process.exit(r.success ? 0 : 1);
    })
    .catch((err) => {
      console.error("Fatal:", err);
      process.exit(1);
    });
}
