import { SCENARIO_NGFS_MAP, HORIZON_YEARS } from "./transition-risk-types";
import type { StrandedAssetResult, TRCalculationInput } from "./transition-risk-types";

const MAX_USEFUL_LIFE = 40;

function getDependencyCategory(dep: string): string {
  const d = dep.toUpperCase();
  if (["COAL", "OIL", "DIESEL", "FOSSIL_DEPENDENT"].includes(d)) return "FOSSIL";
  if (d === "NATURAL_GAS" || d === "GAS") return "GAS";
  if (d === "GRID_ELECTRICITY" || d === "MIXED") return "GRID";
  if (["RENEWABLES", "SOLAR", "WIND", "HYDRO"].includes(d)) return "RENEWABLE";
  return "UNKNOWN";
}

function estimateRetirementYear(
  dependency: string,
  horizonYear: number,
  scenarioId: string
): number {
  const category = getDependencyCategory(dependency);
  if (category === "RENEWABLE") return horizonYear + 30;

  if (category === "FOSSIL") {
    if (scenarioId === "NGFS_NET_ZERO_2050") return 2035;
    if (scenarioId === "NGFS_DELAYED_TRANSITION") return 2045;
    return 2060;
  }
  if (category === "GAS") {
    if (scenarioId === "NGFS_NET_ZERO_2050") return 2040;
    if (scenarioId === "NGFS_DELAYED_TRANSITION") return 2050;
    return 2070;
  }
  if (category === "GRID") {
    if (scenarioId === "NGFS_NET_ZERO_2050") return 2050;
    if (scenarioId === "NGFS_DELAYED_TRANSITION") return 2055;
    return 2080;
  }
  return horizonYear + 20;
}

export async function calculateStrandedAssets(
  input: TRCalculationInput
): Promise<StrandedAssetResult[]> {
  const ngfsScenario = SCENARIO_NGFS_MAP[input.scenarioId];
  if (!ngfsScenario) return [];

  const referenceYear = HORIZON_YEARS.LONG;

  return input.assets
    .filter((a) => a.energySourceDependency && getDependencyCategory(a.energySourceDependency) !== "RENEWABLE")
    .map((asset) => {
      const retirementYear = estimateRetirementYear(
        asset.energySourceDependency || "",
        referenceYear,
        input.scenarioId
      );

      const currentYear = new Date().getFullYear();
      const constructionYear = asset.constructionYear || currentYear - 20;
      const naturalEndOfLife = constructionYear + MAX_USEFUL_LIFE;
      const replacementValue = asset.replacementValue || 0;

      const isStranded = retirementYear < naturalEndOfLife;
      const lostYears = isStranded ? Math.max(0, naturalEndOfLife - retirementYear) : 0;
      const strandedRatio = Math.min(1, lostYears / MAX_USEFUL_LIFE);
      const strandedValue = Math.round(replacementValue * strandedRatio);

      return {
        scenarioId: input.scenarioId,
        assetId: (asset as any)._id || asset.name,
        assetName: (asset as any).assetName || asset.name,
        retirementYear,
        constructionYear,
        usefulLifeRemaining: Math.max(0, retirementYear - currentYear),
        replacementValue,
        strandedValue,
        isStranded,
      };
    });
}