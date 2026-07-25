import { parseAndSeedNGFS } from "./parsers/ngfs-iiasa";
import { parseAndSeedAEMO } from "./parsers/aemo-isp-2026";
import { parseAndSeedIEA } from "./parsers/iea-weo-2025";

async function run() {
  console.log("═".repeat(50));
  console.log("  EF Sources Refresh — Phase 2");
  console.log("═".repeat(50));

  console.log("\n[1/3] NGFS IIASA Scenario Data");
  console.log("─".repeat(40));
  const ngfsResult = await parseAndSeedNGFS();
  console.log(`  Success: ${ngfsResult.success}`);
  console.log(`  Inserted: ${ngfsResult.insertedCount}`);
  console.log(`  Variables: ${ngfsResult.variablesFound.length > 0 ? ngfsResult.variablesFound.join(", ") : "none"}`);
  console.log(`  Scenarios: ${ngfsResult.scenariosFound.length > 0 ? ngfsResult.scenariosFound.join(", ") : "none"}`);
  console.log(`  Years: ${ngfsResult.yearsRange.min}–${ngfsResult.yearsRange.max}`);
  if (ngfsResult.error) console.log(`  Error: ${ngfsResult.error}`);

  console.log("\n[2/3] IEA WEO 2025 Scenario Data");
  console.log("─".repeat(40));
  const ieaResult = await parseAndSeedIEA();
  console.log(`  Success: ${ieaResult.success}`);
  console.log(`  Inserted: ${ieaResult.insertedCount}`);
  console.log(`  Variables: ${ieaResult.variablesFound.length > 0 ? ieaResult.variablesFound.join(", ") : "none"}`);
  console.log(`  Scenarios: ${ieaResult.scenariosFound.length > 0 ? ieaResult.scenariosFound.join(", ") : "none"}`);
  console.log(`  Years: ${ieaResult.yearsRange.min}–${ieaResult.yearsRange.max}`);
  if (ieaResult.error) console.log(`  Error: ${ieaResult.error}`);

  console.log("\n[3/3] AEMO ISP 2026 Data");
  console.log("─".repeat(40));
  const aemoResult = await parseAndSeedAEMO();
  console.log(`  Success: ${aemoResult.success}`);
  console.log(`  Inserted: ${aemoResult.insertedCount}`);
  console.log(`  Datasets: ${aemoResult.datasetsFound.length > 0 ? aemoResult.datasetsFound.join(", ") : "none"}`);
  console.log(`  Regions: ${aemoResult.regionsFound.length > 0 ? aemoResult.regionsFound.join(", ") : "none"}`);
  console.log(`  Years: ${aemoResult.yearsRange.min}–${aemoResult.yearsRange.max}`);
  if (aemoResult.error) console.log(`  Error: ${aemoResult.error}`);

  console.log("\n" + "═".repeat(50));
  const allOk = ngfsResult.success && ieaResult.success && aemoResult.success;
  console.log(`  Status: ${allOk ? "ALL OK" : "PARTIAL FAILURE"}`);
  console.log("═".repeat(50));

  process.exit(allOk ? 0 : 1);
}

run().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});