import type { NGFSScenarioDataPoint } from "../data/ngfs-data";
import { NGFS_DATA_COLLECTION } from "../data/ngfs-data";
import { SCENARIO_NGFS_MAP, HORIZON_YEARS } from "./transition-risk-types";
import type { EnergyTransitionResult, TRCalculationInput } from "./transition-risk-types";
import { getIeaScenario, getIEAElectricityGeneration, getIEACO2Emissions } from "../iea-service";
import client from "@/lib/mongodb";

function getElectricityShare(points: NGFSScenarioDataPoint[], year: number): number {
  const match = points.find(
    (p) => p.year === year && p.variable === "Secondary Energy|Electricity"
  );
  return match?.value ?? 0;
}

function getEmissionsShare(points: NGFSScenarioDataPoint[], year: number): number {
  const match = points.find(
    (p) => p.year === year && p.variable === "Emissions|CO2"
  );
  return match?.value ?? 0;
}

function getDependencyCategory(dep: string): string {
  const d = dep.toUpperCase();
  if (["COAL", "OIL", "DIESEL", "FOSSIL_DEPENDENT"].includes(d)) return "FOSSIL";
  if (d === "NATURAL_GAS" || d === "GAS") return "GAS";
  if (d === "GRID_ELECTRICITY" || d === "MIXED") return "GRID";
  if (d === "RENEWABLES" || d === "SOLAR" || d === "WIND" || d === "HYDRO") return "RENEWABLE";
  return "UNKNOWN";
}

function estimateTransitionRisk(
  dependency: string,
  baseElectricity: number,
  futureElectricity: number,
  baseEmissions: number,
  futureEmissions: number
): EnergyTransitionResult["transitionRisk"] {
  const category = getDependencyCategory(dependency);
  if (category === "RENEWABLE") return "LOW";

  const electricityDecline = baseElectricity > 0
    ? (baseElectricity - futureElectricity) / baseElectricity
    : 0;
  const emissionDecline = baseEmissions > 0
    ? (baseEmissions - futureEmissions) / baseEmissions
    : 0;
  const decline = Math.max(electricityDecline, emissionDecline);

  if (category === "FOSSIL") {
    if (decline > 0.5) return "CRITICAL";
    if (decline > 0.3) return "HIGH";
    return "MEDIUM";
  }

  if (category === "GAS") {
    if (decline > 0.5) return "HIGH";
    if (decline > 0.3) return "MEDIUM";
    return "LOW";
  }

  if (category === "GRID") {
    if (decline > 0.5) return "HIGH";
    if (decline > 0.3) return "MEDIUM";
    return "LOW";
  }

  return "LOW";
}

function getDepLabel(dependency: string): string {
  const cat = getDependencyCategory(dependency);
  if (cat === "FOSSIL") return dependency.toLowerCase() === "coal" ? "Coal" : dependency.toLowerCase() === "oil" ? "Oil" : "Fossil fuel";
  if (cat === "GAS") return "Natural gas";
  if (cat === "GRID") return "Grid electricity";
  if (cat === "RENEWABLE") return "Renewables";
  return dependency || "Unknown";
}

function describeRisk(
  dependency: string,
  risk: EnergyTransitionResult["transitionRisk"]
): string {
  const depLabel = getDepLabel(dependency);

  if (risk === "CRITICAL") return `${depLabel} — rapid phase-out expected, immediate transition needed`;
  if (risk === "HIGH") return `${depLabel} — significant transition pressure by 2040`;
  if (risk === "MEDIUM") return `${depLabel} — moderate transition exposure`;
  return `${depLabel} — low transition risk`;
}

export async function calculateEnergyTransition(
  input: TRCalculationInput
): Promise<EnergyTransitionResult[]> {
  const useIEA = input.dataSource === "IEA";
  const ngfsScenario = SCENARIO_NGFS_MAP[input.scenarioId];
  if (!ngfsScenario) return [];

  const baseYear = 2025;
  const targetYear = HORIZON_YEARS.LONG;

  let baseElectricity = 0;
  let futureElectricity = 0;
  let baseEmissions = 0;
  let futureEmissions = 0;

  if (useIEA) {
    const ieaScenario = getIeaScenario(input.scenarioId);
    if (!ieaScenario) return [];
    baseElectricity = await getIEAElectricityGeneration(ieaScenario, baseYear);
    futureElectricity = await getIEAElectricityGeneration(ieaScenario, targetYear);
    baseEmissions = await getIEACO2Emissions(ieaScenario, baseYear);
    futureEmissions = await getIEACO2Emissions(ieaScenario, targetYear);
  } else {
    const db = (await client.connect()).db("tilnest");
    const electricityPoints = await db
      .collection(NGFS_DATA_COLLECTION)
      .find({
        variable: "Secondary Energy|Electricity",
        scenario: ngfsScenario,
      })
      .toArray() as unknown as NGFSScenarioDataPoint[];

    const emissionsPoints = await db
      .collection(NGFS_DATA_COLLECTION)
      .find({
        variable: "Emissions|CO2",
        scenario: ngfsScenario,
      })
      .toArray() as unknown as NGFSScenarioDataPoint[];

    baseElectricity = getElectricityShare(electricityPoints, baseYear);
    futureElectricity = getElectricityShare(electricityPoints, targetYear);
    baseEmissions = getEmissionsShare(emissionsPoints, baseYear);
    futureEmissions = getEmissionsShare(emissionsPoints, targetYear);
  }

  if (!baseElectricity && !baseEmissions) return [];

  return input.assets
    .filter((a) => a.energySourceDependency)
    .map((asset) => {
      const risk = estimateTransitionRisk(
        asset.energySourceDependency || "",
        baseElectricity,
        futureElectricity,
        baseEmissions,
        futureEmissions
      );
      return {
        scenarioId: input.scenarioId,
        assetId: (asset as any)._id || asset.name,
        assetName: (asset as any).assetName || asset.name,
        energySourceDependency: asset.energySourceDependency || "unknown",
        transitionRisk: risk,
        description: describeRisk(asset.energySourceDependency || "", risk),
      };
    });
}