import type { Tier2LivestockInput, Tier2LivestockResult } from "../types";
import { GWP_CH4, ENTERIC_FACTOR, MANURE_FACTOR } from "../constants";
import { efService } from "@/lib/ghg/ef-service";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";

export async function calculateTier2Livestock(input: Tier2LivestockInput, efOverrides?: Record<string, number>): Promise<Tier2LivestockResult & { efMetadata?: EfMetadata[] }> {
  const headCount = input.headCount || 0;

  const gwpFromOverride = efOverrides?.["GWP_CH4"];
  const gwpEmission = gwpFromOverride === undefined ? await efService.getFactor({ category: "GWP", subcategory: "CH4", region: "GLOBAL" }) : null;
  const gwp = gwpFromOverride ?? gwpEmission?.value ?? GWP_CH4;

  const entericKey = `ENTERIC_${input.animalType}_${input.climateRegion}`;
  const entericFromOverride = efOverrides?.["ENTERIC_EF"];
  const entericEmission = entericFromOverride === undefined ? await efService.getFactor({ category: "INTENSITY", subcategory: entericKey, region: "GLOBAL" }) : null;
  const entericFactor = entericFromOverride ?? entericEmission?.value ?? ENTERIC_FACTOR[input.animalType]?.[input.climateRegion] ?? 0;

  const manureKey = `MANURE_${input.manureSystem}_${input.animalType}`;
  const manureFromOverride = efOverrides?.["MANURE_EF"];
  const manureEmission = manureFromOverride === undefined ? await efService.getFactor({ category: "INTENSITY", subcategory: manureKey, region: "GLOBAL" }) : null;
  const manureFactor = manureFromOverride ?? manureEmission?.value ?? MANURE_FACTOR[input.manureSystem]?.[input.animalType] ?? 0;

  const entericCh4Kg = headCount * entericFactor;
  const manureCh4Kg = headCount * manureFactor;
  const entericCO2e = entericCh4Kg * gwp / 1000;
  const manureCO2e = manureCh4Kg * gwp / 1000;
  const scope1CO2e = entericCO2e + manureCO2e;

  const efMetadataList: EfMetadata[] = [];
  if (gwpEmission) {
    efMetadataList.push(buildEfMetadata({
      efSource: gwpEmission.source, efDatasetVersion: gwpEmission.version,
      efYear: gwpEmission.metadata?.publishedYear ?? 2025,
      efCitation: gwpEmission.metadata?.citation ?? "",
      efValue: gwp, efUnit: gwpEmission.unit, efCategory: "GWP",
      noDataAvailable: false, highUncertainty: false,
    }));
  }
  if (entericEmission) {
    efMetadataList.push(buildEfMetadata({
      efSource: entericEmission.source, efDatasetVersion: entericEmission.version,
      efYear: entericEmission.metadata?.publishedYear ?? 2025,
      efCitation: entericEmission.metadata?.citation ?? "",
      efValue: entericFactor, efUnit: entericEmission.unit, efCategory: "INTENSITY",
      noDataAvailable: false, highUncertainty: false,
    }));
  }
  if (manureEmission) {
    efMetadataList.push(buildEfMetadata({
      efSource: manureEmission.source, efDatasetVersion: manureEmission.version,
      efYear: manureEmission.metadata?.publishedYear ?? 2025,
      efCitation: manureEmission.metadata?.citation ?? "",
      efValue: manureFactor, efUnit: manureEmission.unit, efCategory: "INTENSITY",
      noDataAvailable: false, highUncertainty: false,
    }));
  }

  return {
    scope1CO2e,
    entericCO2e,
    manureCO2e,
    entericCh4Kg,
    manureCh4Kg,
    gwpUsed: gwp,
    efMetadata: efMetadataList.length > 0 ? efMetadataList : undefined,
    metadata: {
      animalType: input.animalType,
      headCount,
      climateRegion: input.climateRegion,
      manureSystem: input.manureSystem,
      entericFactor,
      manureFactor,
      entericCh4Kg,
      manureCh4Kg,
      entericCO2e,
      manureCO2e,
    },
  };
}
