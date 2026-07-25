import type { BomItem, Tier3Method } from "../types";

export interface Tier3Input {
  tier3Method: Tier3Method;
  quantityPurchased: number;
  industryEmissionFactor: number;
  bomItems: BomItem[];
  genericProcessingFactor: number;
}

export function calculateTier3(input: Tier3Input): {
  emissionsKgCO2e: number;
  breakdown?: Record<string, number>;
} {
  if (input.tier3Method === "PRODUCT_EF") {
    const emissionsKgCO2e =
      Number(input.quantityPurchased || 0) *
      Number(input.industryEmissionFactor || 0);
    return { emissionsKgCO2e, breakdown: { productEF: emissionsKgCO2e } };
  }

  if (input.tier3Method === "BOM_LEVEL") {
    const bomEmissions = Array.isArray(input.bomItems)
      ? input.bomItems.reduce(
          (total: number, item: BomItem) =>
            total +
            Number(item.materialWeightKg || 0) *
              Number(item.materialEmissionFactor || 0),
          0
        )
      : 0;

    const emissionsKgCO2e =
      bomEmissions + Number(input.genericProcessingFactor || 0);

    return {
      emissionsKgCO2e,
      breakdown: { bomEmissions, processingFactor: input.genericProcessingFactor || 0 },
    };
  }

  return { emissionsKgCO2e: 0 };
}
