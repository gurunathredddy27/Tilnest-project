import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import type { ScenarioAsset, NGFSScenarioId } from "@/lib/ghg/scenario-analysis/types";
import { calculateTransitionRisk } from "@/lib/ghg/scenario-analysis/calculators";
import { calculatePhysicalRiskHEV } from "@/lib/ghg/scenario-analysis/calculators/hazard-exposure-vulnerability";
import { calculateClimateVaR } from "@/lib/ghg/scenario-analysis/calculators/climate-var";
import { runMonteCarlo } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo";
import { calculateICAAPBuffer } from "@/lib/ghg/scenario-analysis/calculators/icaap-buffer";
import type {
  TRCalculationInput,
  TransitionVaRResult,
} from "@/lib/ghg/scenario-analysis/calculators/transition-risk-types";
import type { PhysicalRiskSummary } from "@/lib/ghg/scenario-analysis/calculators/physical-risk-types";
import type { MCInput, MCOutput } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";

const icaapSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().min(1),
  currentCapital: z.number().min(0).optional().default(0),
  scenarioIds: z.array(z.string()).optional(),
  useCopula: z.boolean().optional().default(false),
  numRuns: z.number().int().min(100).max(100000).optional().default(10000),
  seed: z.number().int().optional(),
  baselineEBITDA: z.number().optional(),
  totalDebt: z.number().optional(),
  annualDebtService: z.number().optional(),
  baselineRevenue: z.number().optional(),
  lgd: z.number().optional(),
  regulatoryMinimumRatio: z.number().optional(),
  managementBufferPct: z.number().optional(),
  riskWeightedAssets: z.number().optional(),
});

const icaapGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
  scenarioIds: z.string().optional(),
  numRuns: z.coerce.number().int().min(100).max(100000).optional().default(10000),
  useCopula: z.string().optional(),
  seed: z.coerce.number().int().optional(),
  baselineEBITDA: z.coerce.number().optional().default(10000000),
  totalDebt: z.coerce.number().optional().default(5000000),
  annualDebtService: z.coerce.number().optional().default(800000),
  baselineRevenue: z.coerce.number().optional().default(25000000),
  lgd: z.coerce.number().optional().default(0.45),
  regulatoryMinimumRatio: z.coerce.number().optional().default(0.08),
  managementBufferPct: z.coerce.number().optional().default(0.20),
  riskWeightedAssets: z.coerce.number().optional().default(100000000),
  currentCapital: z.coerce.number().optional().default(0),
});

const HORIZON_YEARS: Record<string, number> = { SHORT: 2030, MEDIUM: 2040, LONG: 2050 };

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
    const body = icaapSchema.parse(await req.json());
    const {
      company,
      financialYear,
      scenarioIds,
      baselineEBITDA,
      totalDebt,
      annualDebtService,
      baselineRevenue,
      lgd,
      numRuns,
      useCopula,
      seed,
      regulatoryMinimumRatio,
      managementBufferPct,
      riskWeightedAssets,
      currentCapital,
    } = body;

    const targetScenarios: NGFSScenarioId[] = (scenarioIds as NGFSScenarioId[]) || [
      "NGFS_NET_ZERO_2050",
      "NGFS_DELAYED_TRANSITION",
      "NGFS_CURRENT_POLICIES",
    ];

    const targetHorizons: ("SHORT" | "MEDIUM" | "LONG")[] = ["SHORT", "MEDIUM", "LONG"];

    await client.connect();
    const db = client.db("tilnest");

    const assets = await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .toArray() as unknown as ScenarioAsset[];

    const scope1Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope1");
    const scope2Emissions = await aggregateScopeEmissions(db, company, financialYear, "scope2");

    const allTransitionVaR: TransitionVaRResult[] = [];
    for (const sid of targetScenarios) {
      const tr = await calculateTransitionRisk({
        company,
        financialYear,
        scenarioId: sid,
        scope1Emissions,
        scope2Emissions,
        assets,
      });
      allTransitionVaR.push(...tr.transitionVaR);
    }

    const physicalResults: PhysicalRiskSummary[] = [];
    for (const sid of targetScenarios) {
      for (const horizon of targetHorizons) {
        const result = await calculatePhysicalRiskHEV({
          company,
          financialYear,
          scenarioId: sid,
          horizonYear: HORIZON_YEARS[horizon],
          assets,
        });
        physicalResults.push(result);
      }
    }

    const cvaR = calculateClimateVaR(company, financialYear, allTransitionVaR, physicalResults, targetScenarios);

    const resolvedNumRuns = numRuns || 10000;
    const resolvedLGD = lgd ?? 0.45;

    const mcOutputs: MCOutput[] = [];
    for (const sid of targetScenarios) {
      for (const horizon of targetHorizons) {
        const mcInput: MCInput = {
          company,
          financialYear,
          scenarioId: sid,
          numRuns: resolvedNumRuns,
          useCopula: useCopula ?? true,
          seed: typeof seed === "number" ? seed : undefined,
          baselineEBITDA: baselineEBITDA || 10000000,
          totalDebt: totalDebt || 5000000,
          annualDebtService: annualDebtService || 800000,
          baselineRevenue: baselineRevenue || 25000000,
          lgd: resolvedLGD,
          transitionVaR: allTransitionVaR.filter((t) => t.scenarioId === sid),
          physicalRisk: physicalResults.filter((p) => p.scenarioId === sid),
          horizons: [horizon],
        };
        mcOutputs.push(runMonteCarlo(mcInput));
      }
    }

    const resolvedRWA = riskWeightedAssets || 100000000;

    const icaap = calculateICAAPBuffer({
      company,
      financialYear,
      deterministicCVaR: cvaR.results,
      mcOutputs,
      regulatoryMinimumRatio: regulatoryMinimumRatio ?? 0.08,
      managementBufferPct: managementBufferPct ?? 0.20,
      riskWeightedAssets: resolvedRWA,
      currentCapital: currentCapital || resolvedRWA * (regulatoryMinimumRatio ?? 0.08) * 1.2,
    });

    return NextResponse.json({
      success: true,
      icaap,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        numRuns: resolvedNumRuns,
        useCopula: useCopula ?? true,
        regulatoryMinimumRatio: regulatoryMinimumRatio ?? 0.08,
        managementBufferPct: managementBufferPct ?? 0.20,
        riskWeightedAssets: resolvedRWA,
        currentCapital: currentCapital || resolvedRWA * (regulatoryMinimumRatio ?? 0.08) * 1.2,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Failed to calculate ICAAP buffer";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = icaapGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;
    const scenarioIdsParam = params.scenarioIds;
    const numRuns = params.numRuns;
    const useCopula = params.useCopula !== "false";
    const seed = params.seed;
    const baselineEBITDA = params.baselineEBITDA;
    const totalDebt = params.totalDebt;
    const annualDebtService = params.annualDebtService;
    const baselineRevenue = params.baselineRevenue;
    const lgd = params.lgd;
    const regulatoryMinimumRatio = params.regulatoryMinimumRatio;
    const managementBufferPct = params.managementBufferPct;
    const riskWeightedAssets = params.riskWeightedAssets;
    const currentCapitalParam = params.currentCapital;
    const currentCapital = currentCapitalParam > 0 ? currentCapitalParam : riskWeightedAssets * regulatoryMinimumRatio * 1.2;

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

    const targetHorizons: ("SHORT" | "MEDIUM" | "LONG")[] = ["SHORT", "MEDIUM", "LONG"];

    const allTransitionVaR: TransitionVaRResult[] = [];
    for (const sid of targetScenarios) {
      const tr = await calculateTransitionRisk({
        company,
        financialYear,
        scenarioId: sid,
        scope1Emissions,
        scope2Emissions,
        assets,
      });
      allTransitionVaR.push(...tr.transitionVaR);
    }

    const physicalResults: PhysicalRiskSummary[] = [];
    for (const sid of targetScenarios) {
      for (const horizon of targetHorizons) {
        const result = await calculatePhysicalRiskHEV({
          company,
          financialYear,
          scenarioId: sid,
          horizonYear: HORIZON_YEARS[horizon],
          assets,
        });
        physicalResults.push(result);
      }
    }

    const cvaR = calculateClimateVaR(company, financialYear, allTransitionVaR, physicalResults, targetScenarios);

    const mcOutputs: MCOutput[] = [];
    for (const sid of targetScenarios) {
      for (const horizon of targetHorizons) {
        mcOutputs.push(runMonteCarlo({
          company,
          financialYear,
          scenarioId: sid,
          numRuns,
          useCopula,
          seed,
          baselineEBITDA,
          totalDebt,
          annualDebtService,
          baselineRevenue,
          lgd,
          transitionVaR: allTransitionVaR.filter((t) => t.scenarioId === sid),
          physicalRisk: physicalResults.filter((p) => p.scenarioId === sid),
          horizons: [horizon],
        }));
      }
    }

    const icaap = calculateICAAPBuffer({
      company,
      financialYear,
      deterministicCVaR: cvaR.results,
      mcOutputs,
      regulatoryMinimumRatio,
      managementBufferPct,
      riskWeightedAssets,
      currentCapital,
    });

    return NextResponse.json({
      success: true,
      icaap,
      metadata: {
        company,
        financialYear,
        scenarioCount: targetScenarios.length,
        assetCount: assets.length,
        numRuns,
        useCopula,
        regulatoryMinimumRatio,
        managementBufferPct,
        riskWeightedAssets,
        currentCapital,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Failed to calculate ICAAP buffer";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
