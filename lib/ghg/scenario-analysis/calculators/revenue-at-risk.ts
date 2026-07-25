import type { NGFSScenarioDataPoint } from "../data/ngfs-data";
import { NGFS_DATA_COLLECTION } from "../data/ngfs-data";
import { SCENARIO_NGFS_MAP, HORIZON_YEARS } from "./transition-risk-types";
import type { RevenueAtRiskResult, TRCalculationInput } from "./transition-risk-types";
import client from "@/lib/mongodb";

function getGDP(points: NGFSScenarioDataPoint[], year: number): number {
  const match = points.find(
    (p) => p.year === year && p.variable === "GDP|PPP"
  );
  return match?.value ?? 0;
}

export async function calculateRevenueAtRisk(
  input: TRCalculationInput
): Promise<RevenueAtRiskResult[]> {
  const ngfsScenario = SCENARIO_NGFS_MAP[input.scenarioId];
  if (!ngfsScenario) return [];

  const db = (await client.connect()).db("tilnest");
  const gdpPoints = await db
    .collection(NGFS_DATA_COLLECTION)
    .find({
      variable: "GDP|PPP",
      scenario: ngfsScenario,
    })
    .toArray() as unknown as NGFSScenarioDataPoint[];

  if (gdpPoints.length < 2) return [];

  const baseYear = 2025;
  const baseGDP = getGDP(gdpPoints, baseYear);
  if (!baseGDP) return [];

  const totalDailyRevenue = input.assets.reduce(
    (sum, a) => sum + (a.dailyRevenueAtRisk || 0),
    0
  );
  const annualRevenueExposure = totalDailyRevenue * 365;

  const years = Object.values(HORIZON_YEARS).filter((y) =>
    gdpPoints.some((p) => p.year === y)
  );

  return years.map((year) => {
    const futureGDP = getGDP(gdpPoints, year);
    const gdpDeltaPercent = baseGDP > 0
      ? Math.round(((futureGDP - baseGDP) / baseGDP) * 10000) / 100
      : 0;
    const revenueAtRisk = Math.max(
      0,
      annualRevenueExposure * (Math.abs(gdpDeltaPercent) / 100)
    );

    return {
      scenarioId: input.scenarioId,
      year,
      gdpDeltaPercent,
      revenueExposure: Math.round(annualRevenueExposure),
      revenueAtRisk: Math.round(revenueAtRisk),
    };
  });
}