import type { IEADataPoint, IEAVariable, IEAScenarioName } from "./data/iea-data";
import { IEA_DATA_COLLECTION, IEA_NGFS_SCENARIO_MAP } from "./data/iea-data";
import client from "@/lib/mongodb";

export interface IEAServiceConfig {
  region?: string;
}

function getIeaValue(points: IEADataPoint[], variable: IEAVariable, year: number): number {
  const match = points.find((p) => p.year === year && p.variable === variable);
  return match?.value ?? 0;
}

export async function queryIEAData(
  variables: IEAVariable[],
  scenario: IEAScenarioName
): Promise<IEADataPoint[]> {
  const db = (await client.connect()).db("tilnest");
  return (await db
    .collection(IEA_DATA_COLLECTION)
    .find({
      variable: { $in: variables },
      scenario,
    })
    .toArray()) as unknown as IEADataPoint[];
}

export async function getIEACarbonPrice(
  scenario: IEAScenarioName,
  year: number
): Promise<number> {
  const points = await queryIEAData(["PRICE_CARBON"], scenario);
  return getIeaValue(points, "PRICE_CARBON", year);
}

export async function getIEACarbonPriceTrajectory(
  scenario: IEAScenarioName
): Promise<{ year: number; price: number }[]> {
  const points = await queryIEAData(["PRICE_CARBON"], scenario);
  return points
    .filter((p) => p.variable === "PRICE_CARBON")
    .map((p) => ({ year: p.year, price: p.value }))
    .sort((a, b) => a.year - b.year);
}

export async function getIEAElectricityGeneration(
  scenario: IEAScenarioName,
  year: number
): Promise<number> {
  const points = await queryIEAData(["ELECTRICITY_GENERATION"], scenario);
  return getIeaValue(points, "ELECTRICITY_GENERATION", year);
}

export async function getIEACO2Emissions(
  scenario: IEAScenarioName,
  year: number
): Promise<number> {
  const points = await queryIEAData(["CO2_EMISSIONS"], scenario);
  return getIeaValue(points, "CO2_EMISSIONS", year);
}

export async function getIEARenewableShare(
  scenario: IEAScenarioName,
  year: number
): Promise<number> {
  const points = await queryIEAData(["RENEWABLE_SHARE"], scenario);
  return getIeaValue(points, "RENEWABLE_SHARE", year);
}

export async function getIEATotalEnergySupply(
  scenario: IEAScenarioName,
  year: number
): Promise<number> {
  const points = await queryIEAData(["TOTAL_ENERGY_SUPPLY"], scenario);
  return getIeaValue(points, "TOTAL_ENERGY_SUPPLY", year);
}

export function getIeaScenario(ngfsScenarioId: string): IEAScenarioName | null {
  return IEA_NGFS_SCENARIO_MAP[ngfsScenarioId] || null;
}
