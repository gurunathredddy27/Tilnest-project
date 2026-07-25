import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import type { ScenarioAsset, NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { calculatePhysicalRiskHEV } from "@/lib/ghg/scenario-analysis/calculators/hazard-exposure-vulnerability";
import type { HEVInput } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";

const physicalRiskSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional(),
  scenarioIds: z.array(z.string()).optional(),
  horizonYear: z.number().optional(),
});

const physicalRiskGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
  horizonYear: z.coerce.number().optional().default(2050),
  scenarioIds: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = physicalRiskSchema.parse(await req.json());
    const { company, financialYear, scenarioIds, horizonYear } = body;

    const fy = financialYear || "FY2026";
    const year = Number(horizonYear) || 2050;

    await client.connect();
    const db = client.db("tilnest");

    const assets = (await db
      .collection("scenario_assets")
      .find({ company, financialYear: fy })
      .toArray()) as unknown as ScenarioAsset[];

    const targetScenarios: NGFSScenarioId[] = (scenarioIds as NGFSScenarioId[]) || [
      "NGFS_NET_ZERO_2050",
      "NGFS_DELAYED_TRANSITION",
      "NGFS_CURRENT_POLICIES",
    ];

    const results = await Promise.all(
      targetScenarios.map((scenarioId) => {
        const input: HEVInput = {
          company,
          financialYear: fy,
          scenarioId,
          horizonYear: year,
          assets,
        };
        return calculatePhysicalRiskHEV(input);
      })
    );

    return NextResponse.json({
      success: true,
      horizonYear: year,
      results,
      metadata: {
        company,
        financialYear: fy,
        assetCount: assets.length,
        scenarioCount: targetScenarios.length,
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
      { success: false, message: "Failed to calculate physical risk HxExV" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = physicalRiskGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;
    const horizonYear = params.horizonYear;
    const scenarioIdsParam = params.scenarioIds;

    await client.connect();
    const db = client.db("tilnest");

    const assets = (await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .toArray()) as unknown as ScenarioAsset[];

    const targetScenarios: NGFSScenarioId[] = scenarioIdsParam
      ? (scenarioIdsParam.split(",") as NGFSScenarioId[])
      : ["NGFS_NET_ZERO_2050", "NGFS_DELAYED_TRANSITION", "NGFS_CURRENT_POLICIES"];

    const results = await Promise.all(
      targetScenarios.map((scenarioId) => {
        const input: HEVInput = {
          company,
          financialYear,
          scenarioId,
          horizonYear,
          assets,
        };
        return calculatePhysicalRiskHEV(input);
      })
    );

    return NextResponse.json({
      success: true,
      horizonYear,
      results,
      metadata: {
        company,
        financialYear,
        assetCount: assets.length,
        scenarioCount: targetScenarios.length,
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
      { success: false, message: "Failed to calculate physical risk HxExV" },
      { status: 500 }
    );
  }
}
