import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const GHG_COLLECTIONS = [
  "ghg_energy_entries",
  "ghg_business_travel",
  "ghg_cat_1_2_entries",
  "ghg_leased_assets",
  "ghg_franchises",
  "ghg_waste",
  "ghg_employee_commuting",
  "ghg_process_emissions",
  "ghg_entries",
];

const SCENARIO_COLLECTIONS = [
  "scenario_transition_risks",
  "scenario_physical_risk_outputs",
  "scenario_opportunity_mappings",
  "scenario_risk_quantifications",
  "scenario_config",
  "scenario_assets",
  "scenario_financial_modeler",
  "scenario_resilience_evaluations",
];

async function countDocs(
  db: any,
  collectionName: string,
  company: string,
  financialYear: string
): Promise<number> {
  try {
    return await db
      .collection(collectionName)
      .countDocuments({ company, financialYear }, { limit: 10000 });
  } catch {
    return 0;
  }
}

async function sumCollections(
  db: any,
  collections: string[],
  company: string,
  financialYear: string
): Promise<number> {
  let total = 0;
  for (const name of collections) {
    total += await countDocs(db, name, company, financialYear);
  }
  return total;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const fy = searchParams.get("fy");

    if (!company || !fy) {
      return NextResponse.json(
        { success: false, error: "Missing company or fy" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const ghgTotal = await sumCollections(db, GHG_COLLECTIONS, company, fy);
    const materialityCount = await countDocs(db, "materiality_assessments", company, fy);
    const transitionCount = await countDocs(db, "ghg_transition_actions", company, fy);
    const scenarioTotal = await sumCollections(db, SCENARIO_COLLECTIONS, company, fy);
    const reportCount = await countDocs(db, "ghg_reporting", company, fy);

    const ghgProgress = Math.min(Math.round((ghgTotal / 20) * 100), 100);
    const materialityProgress = Math.min(Math.round((materialityCount / 2) * 100), 100);
    const transitionProgress = Math.min(Math.round((transitionCount / 5) * 100), 100);
    const scenarioProgress = Math.min(Math.round((scenarioTotal / 10) * 100), 100);
    const reportProgress = Math.min(Math.round((reportCount / 1) * 100), 100);

    return NextResponse.json({
      success: true,
      modules: [
        {
          title: "Materiality Assessment",
          status: materialityProgress >= 100 ? "completed" : materialityProgress > 0 ? "in-progress" : "not-started",
          progress: materialityProgress,
        },
        {
          title: "Full GHG Inventory Builder",
          status: ghgProgress >= 100 ? "completed" : ghgProgress > 0 ? "in-progress" : "not-started",
          progress: ghgProgress,
        },
        {
          title: "Transition Planning",
          status: transitionProgress >= 100 ? "completed" : transitionProgress > 0 ? "in-progress" : "not-started",
          progress: transitionProgress,
        },
        {
          title: "Scenario Analysis",
          status: scenarioProgress >= 100 ? "completed" : scenarioProgress > 0 ? "in-progress" : "not-started",
          progress: scenarioProgress,
        },
        {
          title: "Report Generator",
          status: reportProgress >= 100 ? "completed" : reportProgress > 0 ? "in-progress" : "not-started",
          progress: reportProgress,
        },
      ],
    });
  } catch (error) {
    console.error("Launchpad progress error:", error);

    return NextResponse.json(
      { success: false, error: "Failed to load progress" },
      { status: 500 }
    );
  }
}
