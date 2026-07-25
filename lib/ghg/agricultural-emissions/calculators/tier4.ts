import type { Tier4Input, Tier4Result } from "../types";
import { MARKET_PRICE_LIVESTOCK, MARKET_PRICE_FERTILIZER, ENTERIC_FACTOR, MANURE_FACTOR, GWP_CH4, GWP_N2O, N2O_MWR, NITROGEN_EF, CARBON_CONVERSION_FACTOR } from "../constants";
import { efService } from "@/lib/ghg/ef-service";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";

export async function calculateTier4(input: Tier4Input, efOverrides?: Record<string, number>): Promise<Tier4Result & { efMetadata?: EfMetadata[] }> {
  const spend = input.spendAmount || 0;
  let scope1CO2e = 0;
  let estimatedHeadCount: number | undefined;
  let estimatedMassKg: number | undefined;
  const efMetadataList: EfMetadata[] = [];

  if (input.category === "LIVESTOCK" && input.animalType && input.climateRegion && input.manureSystem) {
    const price = MARKET_PRICE_LIVESTOCK[input.animalType] || 1000;
    estimatedHeadCount = price > 0 ? spend / price : 0;
    const headCount = estimatedHeadCount;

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
    scope1CO2e = ((entericCh4Kg + manureCh4Kg) * gwp) / 1000;

    if (gwpEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: gwpEmission.source, efDatasetVersion: gwpEmission.version,
        efYear: gwpEmission.metadata?.publishedYear ?? 2025,
        efCitation: gwpEmission.metadata?.citation ?? "",
        efValue: gwp, efUnit: gwpEmission.unit, efCategory: "GWP",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  } else if (input.category === "FERTILIZER" && input.amendmentType) {
    const pricePerTonne = MARKET_PRICE_FERTILIZER[input.amendmentType] || 500;
    const estimatedTonnes = pricePerTonne > 0 ? spend / pricePerTonne : 0;
    estimatedMassKg = estimatedTonnes * 1000;

    if (input.amendmentType === "LIMESTONE" || input.amendmentType === "DOLOMITE" || input.amendmentType === "UREA") {
      const factor = CARBON_CONVERSION_FACTOR[input.amendmentType] || 0;
      scope1CO2e = estimatedTonnes * factor;
    } else {
      const gwpFromOverride = efOverrides?.["GWP_N2O"];
      const gwpEmission = gwpFromOverride === undefined ? await efService.getFactor({ category: "GWP", subcategory: "N2O", region: "GLOBAL" }) : null;
      const gwp = gwpFromOverride ?? gwpEmission?.value ?? GWP_N2O;

      const nFraction = 0.46;
      const appliedNKg = estimatedMassKg * nFraction;
      const directKg = appliedNKg * (efOverrides?.["NITROGEN_EF_DIRECT"] ?? NITROGEN_EF.DIRECT);
      const volatilizationKg = appliedNKg * (efOverrides?.["NITROGEN_EF_VOLATILIZATION_EF"] ?? NITROGEN_EF.VOLATILIZATION_EF);
      const leachingKg = appliedNKg * (efOverrides?.["NITROGEN_EF_LEACHING_EF"] ?? NITROGEN_EF.LEACHING_EF);
      const totalN2ONKg = directKg + volatilizationKg + leachingKg;
      const totalN2OKg = totalN2ONKg * N2O_MWR;
      scope1CO2e = (totalN2OKg * gwp) / 1000;

      if (gwpEmission) {
        efMetadataList.push(buildEfMetadata({
          efSource: gwpEmission.source, efDatasetVersion: gwpEmission.version,
          efYear: gwpEmission.metadata?.publishedYear ?? 2025,
          efCitation: gwpEmission.metadata?.citation ?? "",
          efValue: gwp, efUnit: gwpEmission.unit, efCategory: "GWP",
          noDataAvailable: false, highUncertainty: false,
        }));
      }
    }
  }

  return {
    scope1CO2e,
    estimatedHeadCount,
    estimatedMassKg,
    highUncertainty: true,
    efMetadata: efMetadataList.length > 0 ? efMetadataList : undefined,
    metadata: {
      spendAmount: spend,
      currency: input.currency,
      category: input.category,
      animalType: input.animalType,
      amendmentType: input.amendmentType,
      estimatedHeadCount,
      estimatedMassKg,
      highUncertainty: true,
    },
  };
}
