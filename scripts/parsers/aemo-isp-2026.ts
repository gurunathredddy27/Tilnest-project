import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { readFileSync, existsSync, readdirSync } from "fs";
import type { AEMODataDoc, AEMOParseResult, AEMODataset, AEMORegion } from "../../lib/ghg/scenario-analysis/data/aemo-data";
import { AEMO_DATA_COLLECTION, AEMO_TARGET_DATASETS, AEMO_COLLECTION_INDEXES } from "../../lib/ghg/scenario-analysis/data/aemo-data";

dotenv.config({ path: resolve(__dirname, "../../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in .env.local");

const DB_NAME = "tilnest";
const AEMO_DATA_DIR = resolve(__dirname, "../../data/ef-sources/aemo-isp-2026");

type AEMOCSVRow = {
  dataset: string;
  region: string;
  year: number;
  variable: string;
  value: number;
  unit: string;
  scenario?: string;
};

function parseCSVWithHeaders(text: string): Record<string, string>[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line) => {
    const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, j) => { row[h] = vals[j] || ""; });
    return row;
  });
}

function detectDataset(filename: string): AEMODataset | null {
  const name = filename.toLowerCase();
  if (name.includes("input") || name.includes("assumption")) return "ISP_INPUTS_ASSUMPTIONS";
  if (name.includes("generation") || name.includes("storage") || name.includes("outlook")) return "GENERATION_STORAGE_OUTLOOK";
  if (name.includes("demand") || name.includes("trace")) return "DEMAND_TRACES";
  if (name.includes("rez") || name.includes("renewable") || name.includes("zone")) return "REZ_BOUNDARIES";
  if (name.includes("fuel")) return "FUEL_PRICE";
  if (name.includes("carbon")) return "CARBON_PRICE";
  if (name.includes("emission")) return "EMISSION_FACTORS";
  return null;
}

function rowToDataPoint(row: Record<string, string>, dataset: AEMODataset): AEMODataDoc | null {
  const region = (row.region || row.REGION || "").toUpperCase().replace(/\s/g, "") as AEMORegion;
  if (!region) return null;

  const year = Number(row.year || row.YEAR || row.Year || 0);
  if (isNaN(year) || year < 2020 || year > 2100) return null;

  const value = Number(row.value || row.VALUE || row.Value || 0);
  if (isNaN(value)) return null;

  const variable = row.variable || row.VARIABLE || row.Variable || row.name || row.Name || "";
  if (!variable) return null;

  const unit = row.unit || row.UNIT || row.Unit || "";

  return {
    dataset,
    region,
    year,
    variable,
    value,
    unit,
    scenario: row.scenario || row.SCENARIO || undefined,
    updatedAt: new Date(),
  };
}

function readDirectoryFiles(): AEMODataDoc[] {
  if (!existsSync(AEMO_DATA_DIR)) return [];

  const files = readdirSync(AEMO_DATA_DIR).filter((f) =>
    f.endsWith(".csv") || f.endsWith(".xlsx")
  );

  const docs: AEMODataDoc[] = [];

  for (const file of files) {
    const dataset = detectDataset(file);
    if (!dataset || !AEMO_TARGET_DATASETS.includes(dataset)) continue;

    const filePath = resolve(AEMO_DATA_DIR, file);
    let rows: Record<string, string>[] = [];

    try {
      const text = readFileSync(filePath, "utf-8");
      rows = parseCSVWithHeaders(text);
    } catch {
      // skip xlsx files for now — handled by user conversion
      continue;
    }

    for (const row of rows) {
      const doc = rowToDataPoint(row, dataset);
      if (doc) docs.push(doc);
    }
  }

  return docs;
}

export async function parseAndSeedAEMO(): Promise<AEMOParseResult> {
  const docs = readDirectoryFiles();

  if (docs.length === 0) {
    return {
      success: false,
      insertedCount: 0,
      datasetsFound: [],
      regionsFound: [],
      yearsRange: { min: 0, max: 0 },
      error: "No AEMO data files found. Place CSV files in data/ef-sources/aemo-isp-2026/",
    };
  }

  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll = db.collection(AEMO_DATA_COLLECTION);

  for (const idx of AEMO_COLLECTION_INDEXES) {
    try { await coll.createIndex(idx.key as Record<string, 1 | -1>, { unique: idx.unique }); } catch { /* ignore */ }
  }

  let insertedCount = 0;
  for (const doc of docs) {
    try {
      await coll.updateOne(
        { dataset: doc.dataset, region: doc.region, year: doc.year, variable: doc.variable },
        { $set: doc },
        { upsert: true }
      );
      insertedCount++;
    } catch { /* duplicate — skip */ }
  }

  await client.close();

  const datasetsFound = [...new Set(docs.map((d) => d.dataset))];
  const regionsFound = [...new Set(docs.map((d) => d.region))];
  const years = docs.map((d) => d.year);

  return {
    success: true,
    insertedCount,
    datasetsFound,
    regionsFound,
    yearsRange: { min: Math.min(...years), max: Math.max(...years) },
  };
}

if (require.main === module) {
  parseAndSeedAEMO()
    .then((r) => {
      console.log("\nAEMO Parse Result:", JSON.stringify(r, null, 2));
      process.exit(r.success ? 0 : 1);
    })
    .catch((err) => {
      console.error("Fatal:", err);
      process.exit(1);
    });
}