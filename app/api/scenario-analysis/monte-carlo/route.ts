import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import type { ScenarioAsset, NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { calculateTransitionRisk } from "@/lib/ghg/scenario-analysis/calculators";
import { calculatePhysicalRiskHEV } from "@/lib/ghg/scenario-analysis/calculators/hazard-exposure-vulnerability";
import { runMonteCarlo } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo";
import type {
  TRCalculationInput,
  TransitionVaRResult,
} from "@/lib/ghg/scenario-analysis/calculators/transition-risk-types";
import type { HEVInput } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import type { PhysicalRiskSummary } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import type { MCInput, RiskVariable, DistributionSpec } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";

const mcSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().min(1),
  scenarioId: z.string().min(1),
  numRuns: z.number().int().min(100).max(100000).default(10000),
  useCopula: z.boolean().optional().default(false),
  seed: z.number().int().optional(),
  horizon: z.enum(["SHORT", "MEDIUM", "LONG"]).optional().default("LONG"),
  baselineEBITDA: z.number().optional(),
  totalDebt: z.number().optional(),
  annualDebtService: z.number().optional(),
  baselineRevenue: z.number().optional(),
  lgd: z.number().optional(),
  distributions: z.any().optional(),
  correlationMatrix: z.any().optional(),
  horizons: z.array(z.enum(["SHORT", "MEDIUM", "LONG"])).optional(),
});

const mcGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
  scenarioId: z.string().optional().default("NGFS_NET_ZERO_2050"),
  numRuns: z.coerce.number().int().optional().default(10000),
  useCopula: z.string().optional(),
  seed: z.coerce.number().int().optional(),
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
    const body = mcSchema.parse(await req.json());
    const {
      company,
      financialYear,
      scenarioId,
      numRuns,
      useCopula,
      seed,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
      distributions,
      correlationMatrix,
      horizons,
    } = body;

    const targetScenarios: NGFSScenarioId[] = [scenarioId as NGFSScenarioId];

    await client.connect();
    const db = client.db("tilnest");

    const assets = await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .toArray() as unknown as ScenarioAsset[];

    const scope1Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope1");
    const scope2Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope2");

    // Compute deterministic Phase 2 transition VaR
    const transitionResults = await Promise.all(
      targetScenarios.map((sid) => {
        const input: TRCalculationInput = {
          company,
          financialYear,
          scenarioId: sid,
          scope1Emissions,
          scope2Emissions,
          assets,
        };
        return calculateTransitionRisk(input);
      })
    );
    const allTransitionVaR: TransitionVaRResult[] = transitionResults.flatMap((r) => r.transitionVaR);

    // Compute deterministic Phase 3 physical risk for all horizons
    const targetHorizons: ("SHORT" | "MEDIUM" | "LONG")[] = horizons || ["SHORT", "MEDIUM", "LONG"];
    const physicalResults: PhysicalRiskSummary[] = [];
    for (const sid of targetScenarios) {
      for (const horizon of targetHorizons) {
        const input: HEVInput = {
          company,
          financialYear,
          scenarioId: sid,
          horizonYear: HORIZON_YEARS[horizon],
          assets,
        };
        const result = await calculatePhysicalRiskHEV(input);
        physicalResults.push(result);
      }
    }

    const mcInput: MCInput = {
      company,
      financialYear,
      scenarioId: scenarioId as NGFSScenarioId,
      numRuns: Math.min(Math.max(numRuns || 10000, 100), 100000),
      useCopula: useCopula ?? true,
      seed: typeof seed === "number" ? seed : undefined,
      distributions: distributions as Partial<Record<RiskVariable, DistributionSpec>> | undefined,
      correlationMatrix,
      baselineEBITDA: baselineEBITDA || 10000000,
      totalDebt: totalDebt || 5000000,
      annualDebtService: annualDebtService || 800000,
      baselineRevenue: baselineRevenue || 25000000,
      lgd: lgd ?? 0.45,
      transitionVaR: allTransitionVaR,
      physicalRisk: physicalResults,
      horizons: targetHorizons,
    };

    const result = runMonteCarlo(mcInput);

    return NextResponse.json({
      success: true,
      result,
      metadata: {
        company,
        financialYear,
        scenarioId,
        numRuns: mcInput.numRuns,
        useCopula: mcInput.useCopula,
        assetCount: assets.length,
        executionTimeMs: result.executionTimeMs,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Failed to run Monte Carlo simulation";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = mcGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;
    const scenarioId = params.scenarioId as NGFSScenarioId;
    const numRuns = params.numRuns;
    const useCopula = params.useCopula !== "false";
    const seed = params.seed;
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

    const targetHorizons: ("SHORT" | "MEDIUM" | "LONG")[] = ["SHORT", "MEDIUM", "LONG"];

    const transitionResults = await calculateTransitionRisk({
      company,
      financialYear,
      scenarioId,
      scope1Emissions,
      scope2Emissions,
      assets,
    });

    const physicalResults: PhysicalRiskSummary[] = [];
    for (const horizon of targetHorizons) {
      const result = await calculatePhysicalRiskHEV({
        company,
        financialYear,
        scenarioId,
        horizonYear: HORIZON_YEARS[horizon],
        assets,
      });
      physicalResults.push(result);
    }

    const mcInput: MCInput = {
      company,
      financialYear,
      scenarioId,
      numRuns,
      useCopula,
      seed,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
      transitionVaR: transitionResults.transitionVaR,
      physicalRisk: physicalResults,
      horizons: targetHorizons,
    };

    const result = runMonteCarlo(mcInput);

    return NextResponse.json({
      success: true,
      result,
      metadata: {
        company,
        financialYear,
        scenarioId,
        numRuns,
        useCopula,
        assetCount: assets.length,
        executionTimeMs: result.executionTimeMs,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Failed to run Monte Carlo simulation";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
