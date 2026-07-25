import type { Tier2CropInput, Tier2CropResult } from "../types";
import { GWP_N2O, N2O_MWR, NITROGEN_EF, CARBON_CONVERSION_FACTOR } from "../constants";
import { efService } from "@/lib/ghg/ef-service";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";

export async function calculateTier2Crop(input: Tier2CropInput, efOverrides?: Record<string, number>): Promise<Tier2CropResult & { efMetadata?: EfMetadata[] }> {
  const massKg = input.appliedMassKg || 0;
  const amendment = input.amendmentType;
  const efMetadataList: EfMetadata[] = [];

  if (amendment === "LIMESTONE" || amendment === "DOLOMITE" || amendment === "UREA") {
    const factor = CARBON_CONVERSION_FACTOR[amendment] || 0;
    const co2Tonnes = (massKg / 1000) * factor;
    return {
      scope1CO2e: co2Tonnes,
      pathway: "CARBON_CO2",
      gasType: "CO2",
      gwpUsed: 1,
      metadata: {
        amendmentType: amendment,
        appliedMassKg: massKg,
        carbonConversionFactor: factor,
        co2Tonnes,
      },
    };
  }

  const gwpFromOverride = efOverrides?.["GWP_N2O"];
  const gwpEmission = gwpFromOverride === undefined ? await efService.getFactor({ category: "GWP", subcategory: "N2O", region: "GLOBAL" }) : null;
  const gwp = gwpFromOverride ?? gwpEmission?.value ?? GWP_N2O;

  const nFraction = input.nitrogenFraction != null ? input.nitrogenFraction / 100 : 0;
  const appliedNKg = massKg * nFraction;
  const directKg = appliedNKg * (efOverrides?.["NITROGEN_EF_DIRECT"] ?? NITROGEN_EF.DIRECT);
  const volatilizationKg = appliedNKg * (efOverrides?.["NITROGEN_EF_VOLATILIZATION_EF"] ?? NITROGEN_EF.VOLATILIZATION_EF);
  const leachingKg = appliedNKg * (efOverrides?.["NITROGEN_EF_LEACHING_EF"] ?? NITROGEN_EF.LEACHING_EF);
  const totalN2ONKg = directKg + volatilizationKg + leachingKg;
  const totalN2OKg = totalN2ONKg * N2O_MWR;
  const scope1CO2e = (totalN2OKg * gwp) / 1000;

  if (gwpEmission) {
    efMetadataList.push(buildEfMetadata({
      efSource: gwpEmission.source, efDatasetVersion: gwpEmission.version,
      efYear: gwpEmission.metadata?.publishedYear ?? 2025,
      efCitation: gwpEmission.metadata?.citation ?? "",
      efValue: gwp, efUnit: gwpEmission.unit, efCategory: "GWP",
      noDataAvailable: false, highUncertainty: false,
    }));
  }

  return {
    scope1CO2e,
    pathway: "NITROGEN_N2O",
    gasType: "N2O",
    gwpUsed: gwp,
    efMetadata: efMetadataList.length > 0 ? efMetadataList : undefined,
    metadata: {
      amendmentType: amendment,
      appliedMassKg: massKg,
      nitrogenFraction: nFraction,
      appliedNKg,
      directN2ONKg: directKg,
      volatilizationN2ONKg: volatilizationKg,
      leachingN2ONKg: leachingKg,
      totalN2ONKg,
      totalN2OKg,
      scope1CO2e,
    },
  };
}
