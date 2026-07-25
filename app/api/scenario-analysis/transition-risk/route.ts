import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import type { ScenarioAsset, NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { calculateTransitionRisk } from "@/lib/ghg/scenario-analysis/calculators";
import type { TRCalculationInput } from "@/lib/ghg/scenario-analysis/calculators";
import { HORIZON_YEARS } from "@/lib/ghg/scenario-analysis/calculators/transition-risk-types";

const transitionRiskSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().min(1),
  scenarioIds: z.array(z.string()).optional(),
});

const transitionRiskGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
  scenarioIds: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = transitionRiskSchema.parse(await req.json());
    const { company, financialYear, scenarioIds } = body;

    await client.connect();
    const db = client.db("tilnest");

    const assets = await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .toArray() as unknown as ScenarioAsset[];

    const scope1Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope1");
    const scope2Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope2");

    const targetScenarios: NGFSScenarioId[] = (scenarioIds as NGFSScenarioId[]) || [
      "NGFS_NET_ZERO_2050",
      "NGFS_DELAYED_TRANSITION",
      "NGFS_CURRENT_POLICIES",
    ];

    const results = await Promise.all(
      targetScenarios.map((scenarioId) => {
        const input: TRCalculationInput = {
          company,
          financialYear,
          scenarioId,
          scope1Emissions,
          scope2Emissions,
          assets,
        };
        return calculateTransitionRisk(input);
      })
    );

    return NextResponse.json({
      success: true,
      results,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        scope1Emissions,
        scope2Emissions,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to calculate transition risk" },
      { status: 500 }
    );
  }
}

async function aggregateScopeEmissions(
  db: any,
  company: string,
  financialYear: string,
  scope: string
): Promise<number> {
  const total = await db
    .collection("ghg_entries")
    .aggregate([
      { $match: { company, financialYear, scope } },
      { $group: { _id: null, total: { $sum: "$emissions" } } },
    ])
    .toArray();
  return total.length > 0 ? total[0].total : 0;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = transitionRiskGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;
    const scenarioIdsParam = params.scenarioIds;

    await client.connect();
    const db = client.db("tilnest");

    const assets = await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .toArray() as unknown as ScenarioAsset[];

    const scope1Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope1");
    const scope2Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope2");

    const targetScenarios: NGFSScenarioId[] = scenarioIdsParam
      ? (scenarioIdsParam.split(",") as NGFSScenarioId[])
      : ["NGFS_NET_ZERO_2050", "NGFS_DELAYED_TRANSITION", "NGFS_CURRENT_POLICIES"];

    const results = await Promise.all(
      targetScenarios.map((scenarioId) => {
        const input: TRCalculationInput = {
          company,
          financialYear,
          scenarioId,
          scope1Emissions,
          scope2Emissions,
          assets,
        };
        return calculateTransitionRisk(input);
      })
    );

    return NextResponse.json({
      success: true,
      results,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        scope1Emissions,
        scope2Emissions,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to calculate transition risk" },
      { status: 500 }
    );
  }
}