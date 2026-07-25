import { getGwpFactor, getEquipmentCategory } from "./refrigerantGwp";
import { efService } from "./ef-service";
import { buildEfMetadata, type EfMetadata } from "./ef-metadata";

export type RefrigerantInput = {
  path: "A" | "B" | "C";
  refrigerantType: string;
  unit: "kg" | "lbs";

  amountAdded?: number;
  equipmentTotalCapacity?: number;
  amountRecovered?: number;
  equipmentCategory?: string;
  monthsActive?: number;
  efOverrides?: Record<string, number>;
  efMetadata?: EfMetadata;
};

export type RefrigerantResult = {
  baseUnitNormalizedAmount: number;
  gwpFactor: number;
  leakedAmount: number;
  scope1CO2e: number;
  highUncertainty: boolean;
  error?: string;
  efMetadata?: EfMetadata;
  efMetadataLeakRate?: EfMetadata;
};

function normalizeToKg(value: number, unit: "kg" | "lbs"): number {
  if (unit === "lbs") return value * 0.453592;
  return value;
}

export async function calculateRefrigerant(input: RefrigerantInput): Promise<RefrigerantResult> {
  const gwpFactorEmission = await efService.getFactor({
    category: "REFRIGERANT_GWP",
    subcategory: input.refrigerantType,
    region: "GLOBAL",
  });
  const gwpFactor = input.efOverrides?.["REFRIGERANT_GWP"] ?? gwpFactorEmission?.value ?? getGwpFactor(input.refrigerantType);

  // When user selected a non-CUSTOM EF source, use the gateway's efMetadata for provenance
  const hasGwpOverride = !!input.efOverrides?.["REFRIGERANT_GWP"];
  const gwMeta = hasGwpOverride ? input.efMetadata : undefined;

  const gwpMeta = buildEfMetadata({
    efSource: gwMeta?.efSource ?? gwpFactorEmission?.source ?? "CUSTOM",
    efDatasetVersion: gwMeta?.efDatasetVersion ?? gwpFactorEmission?.version ?? "",
    efYear: gwMeta?.efYear ?? gwpFactorEmission?.metadata?.publishedYear ?? new Date().getFullYear(),
    efCitation: gwMeta?.efCitation ?? gwpFactorEmission?.metadata?.citation ?? "Hardcoded fallback",
    efValue: gwpFactor,
    efUnit: gwMeta?.efUnit ?? gwpFactorEmission?.unit ?? "dimensionless",
    efCategory: "REFRIGERANT_GWP",
    isCustomOverride: gwMeta?.isCustomOverride ?? false,
    customOverrideJustification: gwMeta?.customOverrideJustification ?? "",
    noDataAvailable: gwpFactor === 0,
    highUncertainty: false,
  });

  if (gwpFactor === 0) {
    return {
      baseUnitNormalizedAmount: 0,
      gwpFactor: 0,
      leakedAmount: 0,
      scope1CO2e: 0,
      highUncertainty: false,
      error: `Unknown refrigerant type: ${input.refrigerantType}`,
      efMetadata: gwpMeta,
    };
  }

  let leakedAmount = 0;
  let highUncertainty = false;
  let leakRateMeta: EfMetadata | undefined;

  if (input.path === "A") {
    const amountKg = normalizeToKg(input.amountAdded || 0, input.unit);
    leakedAmount = amountKg;
  }

  if (input.path === "B") {
    const totalKg = normalizeToKg(input.equipmentTotalCapacity || 0, input.unit);
    const recoveredKg = normalizeToKg(input.amountRecovered || 0, input.unit);

    if (recoveredKg > totalKg) {
      return {
        baseUnitNormalizedAmount: totalKg,
        gwpFactor,
        leakedAmount: 0,
        scope1CO2e: 0,
        highUncertainty: false,
        error: "Amount recovered cannot exceed equipment total capacity.",
        efMetadata: gwpMeta,
      };
    }

    leakedAmount = totalKg - recoveredKg;
  }

  if (input.path === "C") {
    const leakRateEmission = await efService.getFactor({
      category: "EQUIPMENT_LEAK_RATE",
      subcategory: input.equipmentCategory || "",
      region: "GLOBAL",
    });
    const hardcodedCategory = getEquipmentCategory(input.equipmentCategory || "");
    const defaultLeakRate = input.efOverrides?.["EQUIPMENT_LEAK_RATE"] ?? leakRateEmission?.value ?? hardcodedCategory?.defaultLeakRate ?? 0;

    const hasLeakRateOverride = !!input.efOverrides?.["EQUIPMENT_LEAK_RATE"];
    const lrMeta = hasLeakRateOverride ? input.efMetadata : undefined;

    leakRateMeta = buildEfMetadata({
      efSource: lrMeta?.efSource ?? leakRateEmission?.source ?? "CUSTOM",
      efDatasetVersion: lrMeta?.efDatasetVersion ?? leakRateEmission?.version ?? "",
      efYear: lrMeta?.efYear ?? leakRateEmission?.metadata?.publishedYear ?? new Date().getFullYear(),
      efCitation: lrMeta?.efCitation ?? leakRateEmission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: defaultLeakRate,
      efUnit: lrMeta?.efUnit ?? leakRateEmission?.unit ?? "fraction",
      efCategory: "EQUIPMENT_LEAK_RATE",
      isCustomOverride: lrMeta?.isCustomOverride ?? false,
      customOverrideJustification: lrMeta?.customOverrideJustification ?? "",
      noDataAvailable: defaultLeakRate === 0,
      highUncertainty: false,
    });

    if (defaultLeakRate === 0) {
      return {
        baseUnitNormalizedAmount: 0,
        gwpFactor: 0,
        leakedAmount: 0,
        scope1CO2e: 0,
        highUncertainty: false,
        error: `Unknown equipment category: ${input.equipmentCategory}`,
        efMetadata: gwpMeta,
        efMetadataLeakRate: leakRateMeta,
      };
    }

    const totalKg = normalizeToKg(input.equipmentTotalCapacity || 0, input.unit);
    const months = input.monthsActive ?? 12;
    const proration = months / 12;

    leakedAmount = totalKg * defaultLeakRate * proration;
    highUncertainty = true;
  }

  const scope1CO2e = leakedAmount * gwpFactor;

  return {
    baseUnitNormalizedAmount: input.unit === "lbs"
      ? normalizeToKg(input.amountAdded || input.equipmentTotalCapacity || 0, input.unit)
      : input.path === "A" ? (input.amountAdded || 0) : (input.equipmentTotalCapacity || 0),
    gwpFactor,
    leakedAmount,
    scope1CO2e,
    highUncertainty,
    efMetadata: gwpMeta,
    efMetadataLeakRate: leakRateMeta,
  };
}
