import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import type { ScenarioAsset, NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { calculateTransitionRisk } from "@/lib/ghg/scenario-analysis/calculators";
import { calculatePhysicalRiskHEV } from "@/lib/ghg/scenario-analysis/calculators/hazard-exposure-vulnerability";
import { calculateFinancialMetrics } from "@/lib/ghg/scenario-analysis/calculators/financial-metrics";
import type {
  TRCalculationInput,
  TransitionVaRResult,
} from "@/lib/ghg/scenario-analysis/calculators/transition-risk-types";
import type { HEVInput } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import type { PhysicalRiskSummary } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import type { FinancialMetricsInput } from "@/lib/ghg/scenario-analysis/calculators/financial-metrics-types";

const financialMetricsSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().min(1),
  scenarioIds: z.array(z.string()).optional(),
  baselineEBITDA: z.number(),
  totalDebt: z.number(),
  annualDebtService: z.number(),
  baselineRevenue: z.number(),
  lgd: z.number().optional(),
});

const financialMetricsGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
  scenarioIds: z.string().optional(),
  baselineEBITDA: z.coerce.number().optional().default(10000000),
  totalDebt: z.coerce.number().optional().default(5000000),
  annualDebtService: z.coerce.number().optional().default(800000),
  baselineRevenue: z.coerce.number().optional().default(25000000),
  lgd: z.coerce.number().optional().default(0.45),
});

const HORIZON_YEARS = { SHORT: 2030, MEDIUM: 2040, LONG: 2050 };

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

export async function POST(req: Request) {
  try {
    const body = financialMetricsSchema.parse(await req.json());
    const {
      company,
      financialYear,
      scenarioIds,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
    } = body;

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

    // Compute transition VaR for all scenarios
    const transitionResults = await Promise.all(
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

    const allTransitionVaR: TransitionVaRResult[] = transitionResults.flatMap(
      (r) => r.transitionVaR
    );

    // Compute physical risk for all scenarios × horizons
    const physicalResults: PhysicalRiskSummary[] = [];
    for (const scenarioId of targetScenarios) {
      for (const horizonYear of Object.values(HORIZON_YEARS)) {
        const input: HEVInput = {
          company,
          financialYear,
          scenarioId,
          horizonYear,
          assets,
        };
        const result = await calculatePhysicalRiskHEV(input);
        physicalResults.push(result);
      }
    }

    // Build financial metrics input
    const fmInput: FinancialMetricsInput = {
      company,
      financialYear,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd: lgd ?? 0.45,
      transitionVaR: allTransitionVaR,
      physicalRisk: physicalResults,
      scenarioIds: targetScenarios,
    };

    const metrics = calculateFinancialMetrics(fmInput);

    return NextResponse.json({
      success: true,
      metrics,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        baselineEBITDA,
        totalDebt,
        annualDebtService,
        baselineRevenue,
        lgd: lgd ?? 0.45,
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
      { success: false, message: "Failed to calculate financial metrics" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = financialMetricsGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;
    const scenarioIdsParam = params.scenarioIds;
    const baselineEBITDA = params.baselineEBITDA;
    const totalDebt = params.totalDebt;
    const annualDebtService = params.annualDebtService;
    const baselineRevenue = params.baselineRevenue;
    const lgd = params.lgd;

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

    const transitionResults = await Promise.all(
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

    const allTransitionVaR: TransitionVaRResult[] = transitionResults.flatMap(
      (r) => r.transitionVaR
    );

    const physicalResults: PhysicalRiskSummary[] = [];
    for (const scenarioId of targetScenarios) {
      for (const horizonYear of Object.values(HORIZON_YEARS)) {
        const input: HEVInput = {
          company,
          financialYear,
          scenarioId,
          horizonYear,
          assets,
        };
        const result = await calculatePhysicalRiskHEV(input);
        physicalResults.push(result);
      }
    }

    const fmInput: FinancialMetricsInput = {
      company,
      financialYear,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
      transitionVaR: allTransitionVaR,
      physicalRisk: physicalResults,
      scenarioIds: targetScenarios,
    };

    const metrics = calculateFinancialMetrics(fmInput);

    return NextResponse.json({
      success: true,
      metrics,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        baselineEBITDA,
        totalDebt,
        annualDebtService,
        baselineRevenue,
        lgd,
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
      { success: false, message: "Failed to calculate financial metrics" },
      { status: 500 }
    );
  }
}
