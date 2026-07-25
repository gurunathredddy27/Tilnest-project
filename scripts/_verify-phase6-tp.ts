import { MongoClient, ObjectId } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(__dirname, "../.env.local") });

const BASE = "http://localhost:3000";
const COMPANY = "phase6-test";
const FY = "FY2026";
const QP = `?company=${COMPANY}&financialYear=${FY}`;

async function apiPost(path: string, body: any) {
  const res = await fetch(`${BASE}${path}${QP}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const text = await res.text();
  try { return { ok: res.ok, status: res.status, data: JSON.parse(text) }; }
  catch { return { ok: res.ok, status: res.status, data: text }; }
}

async function apiGet(path: string) {
  const res = await fetch(`${BASE}${path}`);
  const text = await res.text();
  try { return { ok: res.ok, status: res.status, data: JSON.parse(text) }; }
  catch { return { ok: res.ok, status: res.status, data: text }; }
}

async function main() {
  const uri = process.env.MONGODB_URI!;
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db("tilnest");
  const coll = db.collection("ghg_transition_actions");

  await coll.deleteMany({ company: COMPANY });

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function check(label: string, ok: boolean, detail?: string) {
    if (ok) { console.log(`  [PASS] ${label}`); passed++; }
    else { console.log(`  [FAIL] ${label}${detail ? ` — ${detail}` : ""}`); failed++; errors.push(`${label}: ${detail}`); }
  }

  console.log("═══════════════════════════════════════════");
  console.log("TRANSITION PLANNING");
  console.log("═══════════════════════════════════════════");

  // ───── 1. Add manual action ─────
  console.log("\n── Add manual action ──");
  const r1 = await apiPost("/api/ghg/transition-planning", {
    _action: "create", company: COMPANY, financialYear: FY,
    name: "Test Manual Action", type: "ENERGY_EFFICIENCY", status: "ACTIVE",
    description: "Manual test action", targetYear: 2030,
    capitalInvestment: 100000, expectedEnergySavingsKwh: 50000, currentUtilityRate: 0.25,
    expectedEmissionReductionPct: 30, annualReductionTCO2e: 500,
  });
  check("Manual action created", r1.ok && r1.data?.success, r1.ok ? `id=${r1.data?.insertedId}` : JSON.stringify(r1.data));
  const manualId = r1.data?.insertedId;

  // ───── 2. Add action from Drawdown ─────
  console.log("\n── Add action from Drawdown ──");
  const r2 = await apiPost("/api/ghg/transition-planning", {
    _action: "create", company: COMPANY, financialYear: FY,
    name: "Test Drawdown Action", type: "RENEWABLE_ENERGY", status: "ACTIVE",
    description: "Drawdown-sourced test", targetYear: 2030,
    capitalInvestment: 2000000, expectedEnergySavingsKwh: 300000, currentUtilityRate: 0.25,
    expectedEmissionReductionPct: 60, annualReductionTCO2e: 1700,
    solutionSource: "PROJECT_DRAWDOWN", solutionName: "Onshore Wind Turbines",
    solutionEffectivenessTCO2ePerUnit: 1700,
  });
  check("Drawdown action created", r2.ok && r2.data?.success, r2.ok ? `id=${r2.data?.insertedId}` : JSON.stringify(r2.data));
  const ddId = r2.data?.insertedId;

  // ───── 3. Add action from IRENA ─────
  console.log("\n── Add action from IRENA ──");
  const r3 = await apiPost("/api/ghg/transition-planning", {
    _action: "create", company: COMPANY, financialYear: FY,
    name: "Test IRENA Action", type: "RENEWABLE_ENERGY", status: "ACTIVE",
    description: "IRENA-sourced test", targetYear: 2030,
    capitalInvestment: 1500000, expectedEnergySavingsKwh: 250000, currentUtilityRate: 0.25,
    expectedEmissionReductionPct: 55, annualReductionTCO2e: 1498,
    solutionSource: "IRENA", solutionName: "Onshore Wind",
    solutionEffectivenessTCO2ePerUnit: 1498,
  });
  check("IRENA action created", r3.ok && r3.data?.success, r3.ok ? `id=${r3.data?.insertedId}` : JSON.stringify(r3.data));
  const irId = r3.data?.insertedId;

  // ───── 4. Verify all 3 actions appear ─────
  console.log("\n── Verify actions ──");
  const r4 = await apiGet(`/api/ghg/transition-planning${QP}`);
  check("GET returns success", r4.ok && r4.data?.success);
  check("GET returns 3 actions", r4.data?.actions?.length === 3, `${r4.data?.actions?.length}`);

  const actions = r4.data?.actions || [];
  const findAction = (id: string) => actions.find((a: any) => a._id === id || String(a._id) === id);

  // ───── 5. Edit action ─────
  console.log("\n── Edit action ──");
  const r5 = await apiPost("/api/ghg/transition-planning", {
    _action: "update", id: manualId, company: COMPANY, financialYear: FY,
    name: "Edited Manual Action", annualReductionTCO2e: 600,
  });
  check("Edit action returns success", r5.ok && r5.data?.success);

  const r5b = await apiGet(`/api/ghg/transition-planning${QP}`);
  const editedAction = r5b.data?.actions?.find((a: any) => String(a._id) === manualId);
  check("Edit action name persisted", editedAction?.name === "Edited Manual Action", editedAction?.name);
  check("Edit annualReductionTCO2e persisted", editedAction?.annualReductionTCO2e === 600, `${editedAction?.annualReductionTCO2e}`);

  // ───── 6. ROI calculations ─────
  console.log("\n── ROI calculations ──");
  check("Manual action has netSavings computed", editedAction?.netSavings != null);
  if (editedAction?.netSavings != null) {
    const expectedNetSavings = 50000 * 0.25 * (30/100) * 1000 / 1000; // computed via computeActionROI
    check(`ROI netSavings computed`, editedAction.netSavings !== 0, `ns=${editedAction.netSavings}`);
  }
  check("Manual action has paybackPeriod computed", editedAction?.paybackPeriod != null);
  if (editedAction?.paybackPeriod != null) {
    check(`Payback is finite`, isFinite(editedAction.paybackPeriod));
  }

  // ───── 7. Annual reduction values ─────
  console.log("\n── Annual reduction values ──");
  check("Manual annualReductionTCO2e=600 (after edit)", editedAction?.annualReductionTCO2e === 600);

  const ddAction = findAction(ddId);
  check("Drawdown action has solutionSource", ddAction?.solutionSource === "PROJECT_DRAWDOWN", ddAction?.solutionSource);
  check("Drawdown action has solutionName", ddAction?.solutionName === "Onshore Wind Turbines");

  const irAction = findAction(irId);
  check("IRENA action has solutionSource=IRENA", irAction?.solutionSource === "IRENA", irAction?.solutionSource);
  check("IRENA action has solutionName", irAction?.solutionName === "Onshore Wind", irAction?.solutionName);
  check("IRENA action has solutionEffectiveness", irAction?.solutionEffectivenessTCO2ePerUnit === 1498, `${irAction?.solutionEffectivenessTCO2ePerUnit}`);

  // ───── 8. Duplicate action ─────
  console.log("\n── Duplicate action ──");
  const irActionForDup = findAction(irId);
  const r8 = await apiPost("/api/ghg/transition-planning", {
    _action: "create", company: COMPANY, financialYear: FY,
    name: "Duplicated IRENA Action (copy)",
    type: irActionForDup?.type || "RENEWABLE_ENERGY", status: "ACTIVE",
    description: "Duplicated from IRENA action", targetYear: 2030,
    capitalInvestment: irActionForDup?.capitalInvestment || 1500000,
    expectedEnergySavingsKwh: irActionForDup?.expectedEnergySavingsKwh || 250000,
    currentUtilityRate: 0.25, expectedEmissionReductionPct: 55,
    annualReductionTCO2e: irActionForDup?.annualReductionTCO2e || 1498,
    solutionSource: "IRENA", solutionName: irActionForDup?.solutionName || "Onshore Wind",
    solutionEffectivenessTCO2ePerUnit: irActionForDup?.solutionEffectivenessTCO2ePerUnit || 1498,
  });
  check("Duplicate action created", r8.ok && r8.data?.success, JSON.stringify(r8.data));
  const dupId = r8.data?.insertedId;

  const r8b = await apiGet(`/api/ghg/transition-planning${QP}`);
  check("All 4 actions visible after duplicate", r8b.data?.actions?.length >= 4, `${r8b.data?.actions?.length}`);

  // ───── 9. Activate/deactivate ─────
  console.log("\n── Activate/deactivate ──");
  const r9a = await apiPost("/api/ghg/transition-planning", {
    _action: "update", id: ddId, company: COMPANY, financialYear: FY, isActive: false,
  });
  check("Deactivate action returns success", r9a.ok && r9a.data?.success);

  const ddDocCheck = await coll.findOne({ _id: new ObjectId(ddId) });
  check("Action isActive=false in DB", ddDocCheck?.isActive === false, `isActive=${ddDocCheck?.isActive}`);

  const r9b = await apiPost("/api/ghg/transition-planning", {
    _action: "update", id: ddId, company: COMPANY, financialYear: FY, isActive: true,
  });
  check("Reactivate action returns success", r9b.ok && r9b.data?.success);

  const ddDoc2 = await coll.findOne({ _id: new ObjectId(ddId) });
  check("Action isActive=true after reactivate", ddDoc2?.isActive === true, `isActive=${ddDoc2?.isActive}`);

  // ───── 10. Delete action ─────
  console.log("\n── Delete action ──");
  const r10 = await apiPost("/api/ghg/transition-planning", {
    _action: "delete", id: manualId, company: COMPANY, financialYear: FY,
  });
  check("Delete action returns success", r10.ok && r10.data?.success);

  const r10b = await apiGet(`/api/ghg/transition-planning${QP}`);
  check("Deleted action removed from list",
    !r10b.data?.actions?.some((a: any) => String(a._id) === manualId),
    `Found ${r10b.data?.actions?.length} actions`);

  // ───── 11. MAC Curve ─────
  console.log("\n── MAC Curve ──");
  const macData = r10b.data?.macCurve;
  check("MAC curve exists", macData != null);
  check("MAC has points", macData?.points?.length > 0, `${macData?.points?.length} points`);
  check("MAC has profitableCount", macData?.profitableCount != null);
  check("MAC has totalAbatement", macData?.totalAbatement > 0);

  if (macData?.points?.length > 0) {
    const p = macData.points[0];
    check("MAC point has cumulativeAbatement", p.cumulativeAbatement != null);
    check("MAC point has mac value", p.mac != null);
    check("MAC point has category", p.category != null);
    check("MAC point has actionId", p.actionId != null);
    check("MAC point has name", p.name != null);
  }

  // ───── 12. Benchmarks ─────
  console.log("\n── Benchmarks ──");
  const catalogRes = await fetch("http://localhost:3000/api/transition/solutions/catalog?limit=200");
  const catalogData = await catalogRes.json();
  const ddSols = catalogData.solutions?.filter((s: any) => s.source === "PROJECT_DRAWDOWN" && s.costUsdPerTCO2e != null && s.effectivenessTCO2ePerUnit != null) || [];
  const irSols = catalogData.solutions?.filter((s: any) => s.source === "IRENA" && s.costUsdPerTCO2e != null && s.effectivenessTCO2ePerUnit != null) || [];
  check("Drawdown benchmarks available", ddSols.length > 0, `${ddSols.length}`);
  check("IRENA benchmarks available", irSols.length > 0, `${irSols.length}`);
  check("All IRENA solutions have benchmark data", irSols.length === 9, `${irSols.length}/9`);

  // Clean up
  await coll.deleteMany({ company: COMPANY });

  await client.close();

  console.log(`\n═══════════════════════════════════════════`);
  console.log(`TRANSITION PLANNING + MAC CURVE: ${passed} passed, ${failed} failed`);
  console.log(`═══════════════════════════════════════════`);
  if (errors.length > 0) {
    console.log("\nFailures:");
    errors.forEach(e => console.log(`  - ${e}`));
  }
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
