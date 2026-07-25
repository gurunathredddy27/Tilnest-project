import type { Tier3Input, Tier3Result } from "../types";
import { LAND_FACTOR } from "../constants";
import { efService } from "@/lib/ghg/ef-service";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";

export async function calculateTier3(input: Tier3Input, efOverrides?: Record<string, number>): Promise<Tier3Result & { efMetadata?: EfMetadata }> {
  const hectares = input.hectares || 0;

  const landKey = `LAND_${input.landUseType}_${input.climateRegion}`;
  const landFromOverride = efOverrides?.["LAND_EF"];
  const landEmission = landFromOverride === undefined ? await efService.getFactor({ category: "INTENSITY", subcategory: landKey, region: "GLOBAL" }) : null;
  const factor = landFromOverride ?? landEmission?.value ?? LAND_FACTOR[input.landUseType]?.[input.climateRegion] ?? 0;
  const scope1CO2e = hectares * factor;

  let efMeta: EfMetadata | undefined;
  if (landEmission) {
    efMeta = buildEfMetadata({
      efSource: landEmission.source, efDatasetVersion: landEmission.version,
      efYear: landEmission.metadata?.publishedYear ?? 2025,
      efCitation: landEmission.metadata?.citation ?? "",
      efValue: factor, efUnit: landEmission.unit, efCategory: "INTENSITY",
      noDataAvailable: false, highUncertainty: false,
    });
  }

  return {
    scope1CO2e,
    landFactor: factor,
    efMetadata: efMeta,
    metadata: {
      landUseType: input.landUseType,
      hectares,
      climateRegion: input.climateRegion,
      landFactor: factor,
    },
  };
}
