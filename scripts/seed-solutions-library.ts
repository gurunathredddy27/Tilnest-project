import { MongoClient, type Collection } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { parseDrawdownCSV, parseIRENACSV, parseIPCCCSV } from "./solution-parsers";
import type { ClimateSolution, ParserResult } from "./solution-parsers/types";
import { readFileSync, existsSync } from "fs";

dotenv.config({ path: resolve(__dirname, "../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in .env.local");

const DB_NAME = "tilnest";
const COLLECTION = "solutions_library";

const UNIQUE_KEYS = { source: 1, solutionName: 1, region: 1 };

async function run() {
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll: Collection<ClimateSolution> = db.collection(COLLECTION);

  await coll.createIndex(UNIQUE_KEYS, { unique: true });
  console.log(`Ensured unique index on ${COLLECTION}:`, UNIQUE_KEYS);

  let totalUpserted = 0;
  const allWarnings: string[] = [];

  const csvPath = resolve(__dirname, "../data/solution-sources/drawdown-solutions.csv");
  let drawdownResult: ParserResult;
  if (!existsSync(csvPath)) {
    console.log("  ⚠ Drawdown CSV not found — skipping");
    drawdownResult = { source: "PROJECT_DRAWDOWN" as any, version: "2025.09", solutionCount: 0, solutions: [], warnings: ["CSV not found"] };
  } else {
    const raw = readFileSync(csvPath, "utf-8");
    drawdownResult = parseDrawdownCSV(raw);
  }

  const irenaCsvPath = resolve(__dirname, "../data/solution-sources/irena-solutions.csv");
  let irenaResult: ParserResult;
  if (!existsSync(irenaCsvPath)) {
    console.log("  ⚠ IRENA CSV not found — skipping");
    irenaResult = { source: "IRENA" as any, version: "2025.09", solutionCount: 0, solutions: [], warnings: ["CSV not found"] };
  } else {
    const raw = readFileSync(irenaCsvPath, "utf-8");
    irenaResult = parseIRENACSV(raw);
  }

  const ipccCsvPath = resolve(__dirname, "../data/solution-sources/ipcc-solutions.csv");
  let ipccResult: ParserResult;
  if (!existsSync(ipccCsvPath)) {
    console.log("  ⚠ IPCC CSV not found — skipping");
    ipccResult = { source: "IPCC" as any, version: "2025.09", solutionCount: 0, solutions: [], warnings: ["CSV not found"] };
  } else {
    const raw = readFileSync(ipccCsvPath, "utf-8");
    ipccResult = parseIPCCCSV(raw);
  }

  const parsers: (() => ParserResult)[] = [() => drawdownResult, () => irenaResult, () => ipccResult];

  for (const parserFn of parsers) {
    const result = parserFn();
    console.log(`\n── ${result.source} v${result.version} ──`);
    console.log(`  Parsed: ${result.solutionCount} solutions`);

    if (result.warnings.length > 0) {
      result.warnings.forEach((w) => {
        console.log(`  ⚠ ${w}`);
        allWarnings.push(`[${result.source}] ${w}`);
      });
    }

    if (result.solutions.length === 0) {
      console.log("  No solutions to seed — skipping");
      continue;
    }

    const ops = result.solutions.map((sol) => ({
      updateOne: {
        filter: { source: sol.source, solutionName: sol.solutionName, region: sol.region },
        update: { $set: sol },
        upsert: true,
      },
    }));

    const BATCH_SIZE = 500;
    for (let i = 0; i < ops.length; i += BATCH_SIZE) {
      const batch = ops.slice(i, i + BATCH_SIZE);
      const bulkResult = await coll.bulkWrite(batch, { ordered: false });
      totalUpserted += (bulkResult.upsertedCount || 0) + (bulkResult.modifiedCount || 0);
    }
    console.log(`  Upserted: ${result.solutionCount} solutions`);
  }

  console.log(`\n✅ Seed complete. Total upserted: ${totalUpserted}`);
  if (allWarnings.length > 0) {
    console.log(`\n⚠ Warnings (${allWarnings.length}):`);
    allWarnings.forEach((w) => console.log(`  - ${w}`));
  }

  await client.close();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
