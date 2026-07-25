/**
 * Validate efService coverage — queries MongoDB ef_libraries and
 * compares against hardcoded fallbacks in constants.ts.
 *
 * Run: npx tsx scripts/validate-ef-coverage.ts
 */
import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { HARDCODED_FALLBACKS } from "./ef-parsers/constants";

dotenv.config({ path: resolve(__dirname, "../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI missing");

const DB_NAME = "tilnest";
const COLLECTION = "ef_libraries";

interface CategoryStats {
  category: string;
  dbCount: number;
  fallbackCount: number;
  sources: string[];
  subcategories: string[];
}

async function run() {
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(DB_NAME);
  const coll = db.collection(COLLECTION);

  // Aggregate by category
  const pipeline = [
    {
      $group: {
        _id: "$category",
        count: { $sum: 1 },
        sources: { $addToSet: "$source" },
        subcategories: { $addToSet: "$subcategory" },
      },
    },
    { $sort: { _id: 1 } },
  ];

  const results = await coll.aggregate(pipeline).toArray();

  // Build fallback counts by category
  const fallbackByCategory: Record<string, number> = {};
  for (const [cat, entries] of Object.entries(HARDCODED_FALLBACKS)) {
    fallbackByCategory[cat] = entries.length;
  }

  // All known categories
  const allCategories = new Set<string>([
    ...results.map((r: any) => r._id),
    ...Object.keys(fallbackByCategory),
  ]);

  // Summary
  let totalDB = 0;
  let totalFallback = 0;

  console.log("╔══════════════════════════════════════════════════════════════════╗");
  console.log("║               EF SERVICE COVERAGE REPORT                       ║");
  console.log("╠══════════════════════════════════════════════════════════════════╣");
  console.log(
    "║ " +
      "Category".padEnd(28) +
      "DB".padStart(6) +
      "Fallback".padStart(10) +
      "  " +
      "Sources".padEnd(30) +
      "║"
  );
  console.log("╠══════════════════════════════════════════════════════════════════╣");

  const stats: CategoryStats[] = [];
  for (const cat of [...allCategories].sort()) {
    const dbResult = results.find((r: any) => r._id === cat);
    const dbCount = dbResult?.count || 0;
    const fallbackCount = fallbackByCategory[cat] || 0;
    const sources = dbResult?.sources || [];
    const subcategories = dbResult?.subcategories || [];

    totalDB += dbCount;
    totalFallback += fallbackCount;

    stats.push({ category: cat, dbCount, fallbackCount, sources, subcategories });

    const sourceStr = sources.join(", ") || "—";
    console.log(
      "║ " +
        cat.padEnd(28) +
        String(dbCount).padStart(6) +
        String(fallbackCount).padStart(10) +
        "  " +
        sourceStr.substring(0, 30).padEnd(30) +
        "║"
    );
  }

  console.log("╠══════════════════════════════════════════════════════════════════╣");
  console.log(
    "║ " +
      "TOTAL".padEnd(28) +
      String(totalDB).padStart(6) +
      String(totalFallback).padStart(10) +
      "                                  ║"
  );
  console.log("╚══════════════════════════════════════════════════════════════════╝");

  // Coverage analysis
  console.log("\n── COVERAGE ANALYSIS ──");
  const fullyCovered = stats.filter((s) => s.dbCount > 0 && s.fallbackCount > 0);
  const dbOnly = stats.filter((s) => s.dbCount > 0 && s.fallbackCount === 0);
  const fallbackOnly = stats.filter((s) => s.dbCount === 0 && s.fallbackCount > 0);
  const neither = stats.filter((s) => s.dbCount === 0 && s.fallbackCount === 0);

  console.log(`  Fully covered (DB + fallback): ${fullyCovered.length}`);
  console.log(`  DB only (no fallback needed):   ${dbOnly.length}`);
  console.log(`  Fallback only (no DB data):     ${fallbackOnly.length}`);
  console.log(`  Neither:                        ${neither.length}`);

  if (fallbackOnly.length > 0) {
    console.log("\n── CATEGORIES NEEDING DB SEEDING ──");
    for (const s of fallbackOnly) {
      console.log(`  ⚠ ${s.category}: ${s.fallbackCount} fallback factors, 0 in DB`);
    }
  }

  if (neither.length > 0) {
    console.log("\n── EMPTY CATEGORIES ──");
    for (const s of neither) {
      console.log(`  ○ ${s.category}`);
    }
  }

  // Source distribution
  console.log("\n── SOURCE DISTRIBUTION ──");
  const sourcePipeline = [
    { $group: { _id: "$source", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ];
  const sourceResults = await coll.aggregate(sourcePipeline).toArray();
  for (const s of sourceResults) {
    console.log(`  ${s._id}: ${s.count} factors`);
  }

  // Unique subcategories per category
  console.log("\n── SUBCATEGORY SAMPLES (top 3 per category) ──");
  for (const s of stats.filter((s) => s.dbCount > 0)) {
    const sample = s.subcategories.slice(0, 3).join(", ");
    const more = s.subcategories.length > 3 ? ` (+${s.subcategories.length - 3} more)` : "";
    console.log(`  ${s.category}: ${sample}${more}`);
  }

  console.log(`\nTotal factors in ef_libraries: ${totalDB}`);
  await client.close();
}

run().catch((err) => {
  console.error("Validation failed:", err);
  process.exit(1);
});
