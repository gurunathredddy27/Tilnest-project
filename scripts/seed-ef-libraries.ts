/**
 * Seed script for the ef_libraries MongoDB collection.
 * Runs all registered parsers and upserts results with compound unique key:
 *   { source, version, category, subcategory, region }
 *
 * Run: npx tsx scripts/seed-ef-libraries.ts
 * Idempotent — uses bulkWrite with upsert.
 */
import { MongoClient, type Collection } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import {
  parseNGA2025,
  parseDEFRA2025,
  parseIPCCAR5,
  parseIPCCAR6,
  parseEpaWarm,
  parseUseeio,
  parseGoogleTim,
  parseElectricityMaps,
} from "./ef-parsers";
import type { EmissionFactor, ParserResult } from "./ef-parsers/types";

dotenv.config({ path: resolve(__dirname, "../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in .env.local");

const DB_NAME = "tilnest";
const COLLECTION = "ef_libraries";

// ── Compound unique index ────────────────────────────────────
const UNIQUE_KEYS = {
  source: 1,
  version: 1,
  category: 1,
  subcategory: 1,
  region: 1,
};

async function run() {
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll: Collection<EmissionFactor> = db.collection(COLLECTION);

  // Ensure unique index (idempotent)
  await coll.createIndex(UNIQUE_KEYS, { unique: true });
  console.log(`Ensured unique index on ${COLLECTION}:`, UNIQUE_KEYS);

  // ── Run all parsers ──────────────────────────────────────
  const parsers: (() => ParserResult)[] = [
    parseNGA2025,
    parseDEFRA2025,
    parseIPCCAR5,
    parseIPCCAR6,
    parseEpaWarm,
    parseUseeio,
    parseGoogleTim,
    parseElectricityMaps,
  ];

  let totalUpserted = 0;
  let totalSkipped = 0;
  const allWarnings: string[] = [];

  for (const parserFn of parsers) {
    const result = parserFn();
    console.log(`\n── ${result.source} v${result.version} ──`);
    console.log(`  Parsed: ${result.factorCount} factors`);

    if (result.warnings.length > 0) {
      result.warnings.forEach((w) => {
        console.log(`  ⚠ ${w}`);
        allWarnings.push(`[${result.source}] ${w}`);
      });
    }

    if (result.factors.length === 0) {
      console.log("  No factors to seed — skipping");
      continue;
    }

    // Bulk upsert
    const ops = result.factors.map((factor) => ({
      updateOne: {
        filter: {
          source: factor.source,
          version: factor.version,
          category: factor.category,
          subcategory: factor.subcategory,
          region: factor.region,
        },
        update: { $set: factor },
        upsert: true,
      },
    }));

    // Process in batches of 500
    const BATCH_SIZE = 500;
    for (let i = 0; i < ops.length; i += BATCH_SIZE) {
      const batch = ops.slice(i, i + BATCH_SIZE);
      const res = await coll.bulkWrite(batch, { ordered: false });
      totalUpserted += res.upsertedCount + res.modifiedCount;
      totalSkipped += ops.length - (res.upsertedCount + res.modifiedCount);
      console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1}: upserted=${res.upsertedCount} modified=${res.modifiedCount}`);
    }
  }

  // ── Summary ──────────────────────────────────────────────
  const totalDocs = await coll.countDocuments();
  console.log(`\n═══════════════════════════════════════`);
  console.log(`  Collection: ${COLLECTION}`);
  console.log(`  Total docs in DB: ${totalDocs}`);
  console.log(`  Upserted/Modified this run: ${totalUpserted}`);
  console.log(`  Unchanged: ${totalSkipped}`);
  if (allWarnings.length > 0) {
    console.log(`  Warnings: ${allWarnings.length}`);
  }
  console.log(`═══════════════════════════════════════`);

  await client.close();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
