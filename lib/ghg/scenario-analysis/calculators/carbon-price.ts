import type { NGFSScenarioDataPoint } from "../data/ngfs-data";
import { NGFS_DATA_COLLECTION } from "../data/ngfs-data";
import { SCENARIO_NGFS_MAP, HORIZON_YEARS } from "./transition-risk-types";
import type { CarbonPriceResult, TRCalculationInput } from "./transition-risk-types";
import { getIeaScenario, getIEACarbonPriceTrajectory } from "../iea-service";
import client from "@/lib/mongodb";

function getCarbonPrice(points: NGFSScenarioDataPoint[], year: number): number {
  const match = points.find(
    (p) => p.year === year && p.variable === "Price|Carbon"
  );
  return match?.value ?? 0;
}

export async function calculateCarbonPrice(
  input: TRCalculationInput
): Promise<CarbonPriceResult[]> {
  const useIEA = input.dataSource === "IEA";
  const ngfsScenario = SCENARIO_NGFS_MAP[input.scenarioId];
  if (!ngfsScenario) return [];

  if (useIEA) {
    const ieaScenario = getIeaScenario(input.scenarioId);
    if (!ieaScenario) return [];
    const trajectory = await getIEACarbonPriceTrajectory(ieaScenario);
    if (trajectory.length === 0) return [];
    return trajectory.map(({ year, price }) => ({
      scenarioId: input.scenarioId,
      year,
      carbonPrice: price,
      scope1Liability: input.scope1Emissions * price,
      scope2Liability: input.scope2Emissions * price,
      totalLiability:
        (input.scope1Emissions + input.scope2Emissions) * price,
    }));
  }

  const db = (await client.connect()).db("tilnest");
  const ngfsPoints = await db
    .collection(NGFS_DATA_COLLECTION)
    .find({
      variable: "Price|Carbon",
      scenario: ngfsScenario,
    })
    .toArray() as unknown as NGFSScenarioDataPoint[];

  if (ngfsPoints.length === 0) return [];

  const years = Object.values(HORIZON_YEARS).filter((y) =>
    ngfsPoints.some((p) => p.year === y)
  );

  return years.map((year) => {
    const carbonPrice = getCarbonPrice(ngfsPoints, year);
    return {
      scenarioId: input.scenarioId,
      year,
      carbonPrice,
      scope1Liability: input.scope1Emissions * carbonPrice,
      scope2Liability: input.scope2Emissions * carbonPrice,
      totalLiability:
        (input.scope1Emissions + input.scope2Emissions) * carbonPrice,
    };
  });
}