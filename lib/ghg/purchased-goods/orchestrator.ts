import type {
  PurchasedGoodsInput,
  PurchasedGoodsResult,
  BomItem,
  EfSummaryItem,
} from "./types";
import { normalizeQuantity } from "../unitNormalization";
import { proxyBomLibrary } from "../proxyBomLibrary";
import { calculateTier1 } from "./calculators/tier1";
import { calculateTier2 } from "./calculators/tier2";
import { calculateTier3 } from "./calculators/tier3";
import { calculateTier4 } from "./calculators/tier4";
import { efService } from "../ef-service";
import { buildEfMetadata, type EfMetadata } from "../ef-metadata";

const PRODUCT_SUBCATEGORIES: Record<string, string> = {
  laptop: "LAPTOP",
  smartphone: "SMARTPHONE",
  "desktop computer": "DESKTOP_COMPUTER",
  monitor: "MONITOR",
  printer: "PRINTER",
  tablet: "TABLET",
  server: "SERVER",
  router: "ROUTER",
  "desk chair": "DESK_CHAIR",
  "office desk": "OFFICE_DESK",
  "filing cabinet": "FILING_CABINET",
  whiteboard: "WHITEBOARD",
  "safety helmet": "SAFETY_HELMET",
  "work gloves": "WORK_GLOVES",
  "high-vis vest": "HIGH_VIS_VEST",
  "cardboard box": "CARDBOARD_BOX",
  "plastic bottle": "PLASTIC_BOTTLE",
  pallet: "PALLET",
  electronics: "LAPTOP",
  furniture: "DESK_CHAIR",
  ppe: "SAFETY_HELMET",
  packaging: "CARDBOARD_BOX",
};

function getProductSubcategory(itemCategory: string): string | undefined {
  const key = itemCategory.toLowerCase().trim();
  return PRODUCT_SUBCATEGORIES[key];
}

function overrideOrFallback(
  overrides: Record<string, number> | undefined,
  key: string,
  fallback: number
): number {
  return overrides && key in overrides ? overrides[key] : fallback;
}

export async function calculatePurchasedGoods(
  input: PurchasedGoodsInput
): Promise<PurchasedGoodsResult & { efMetadata?: EfMetadata[] }> {
  const ef = input.efOverrides;

  let normalized = normalizeQuantity(
    Number(input.quantityPurchased || 0),
    input.quantityUnit
  );

  let hardBlock: string | null = null;
  let finalBomItems: BomItem[] = input.bomItems || [];
  let quantityPurchased = input.quantityPurchased;
  let supplierEmissionFactor = input.supplierEmissionFactor;
  let productSubcategory: string | undefined;
  let productEF = undefined as Awaited<ReturnType<typeof efService.getFactor>> | undefined;

  if (
    input.itemType === "PHYSICAL_GOOD" &&
    input.quantityUnit === "unit" &&
    input.tier !== "TIER_1"
  ) {
    productSubcategory = getProductSubcategory(input.itemCategory || "");
    productEF = productSubcategory
      ? await efService.getFactor({ category: "MATERIAL", subcategory: productSubcategory, region: "GLOBAL" })
      : undefined;

    if (productEF) {
      supplierEmissionFactor = overrideOrFallback(
        ef,
        `product-${productSubcategory!.toLowerCase()}`,
        productEF.value
      );
    } else if (input.useProxyBom && input.proxyBom) {
      const proxy = proxyBomLibrary[input.proxyBom as keyof typeof proxyBomLibrary];
      if (proxy) {
        const weightEquivalent =
          Number(input.quantityPurchased || 0) * proxy.averageUnitWeightKg;
        quantityPurchased = weightEquivalent;
        normalized = normalizeQuantity(weightEquivalent, "kg");
      }
    } else {
      hardBlock =
        "Weight information is required for this item. Please enter a weight, select a Proxy BOM, or use Tier 1 with a supplier-provided emission factor.";
      return { emissionsKgCO2e: 0, finalBomItems: [], hardBlock, normalized, efSummary: [] };
    }
  }

  if (input.tier === "TIER_2" && input.useProxyBom && input.proxyBom) {
    const proxy = proxyBomLibrary[input.proxyBom as keyof typeof proxyBomLibrary];
    if (proxy) {
      const totalWeightKg =
        normalized.normalizedQuantityKg ||
        Number(input.quantityPurchased || 0) * proxy.averageUnitWeightKg;

      finalBomItems = proxy.materials.map((item) => ({
        materialName: item.materialName,
        materialWeightKg: totalWeightKg * item.percentage,
        materialEmissionFactor: overrideOrFallback(
          ef,
          `bom-${input.proxyBom}-${item.materialName.toLowerCase().replace(/\s+/g, "-")}`,
          item.materialEmissionFactor
        ),
        proxyGenerated: true,
      }));
    }
  }

  let emissionsKgCO2e = 0;
  let tierBreakdown: Record<string, number> | undefined;
  const efSummary: EfSummaryItem[] = [];
  const efMetadataList: EfMetadata[] = [];

  if (input.tier === "TIER_1") {
    const result = calculateTier1(quantityPurchased, supplierEmissionFactor);
    emissionsKgCO2e = result.emissionsKgCO2e;
    tierBreakdown = { quantityTimesEF: result.emissionsKgCO2e };

    const isOverridden = ef && productSubcategory && `product-${productSubcategory.toLowerCase()}` in ef;
    efSummary.push({
      key: "supplier-ef",
      label: "Supplier Emission Factor",
      value: supplierEmissionFactor,
      unit: "kgCO2e/unit",
      source: isOverridden ? "overridden" : productSubcategory ? "ef_library" : "user",
    });
  }

  if (input.tier === "TIER_2") {
    let localGridEmissionFactor = input.localGridEmissionFactor;
    if (!localGridEmissionFactor || localGridEmissionFactor <= 0) {
      const gridEmission = await efService.getFactor({ category: "GRID_EF", subcategory: "PURCHASED_ELECTRICITY_LOCATION", region: "GLOBAL" });
      if (gridEmission) {
        localGridEmissionFactor = gridEmission.value;
        efMetadataList.push(buildEfMetadata({
          efSource: gridEmission.source, efDatasetVersion: gridEmission.version,
          efYear: gridEmission.metadata?.publishedYear ?? 2025,
          efCitation: gridEmission.metadata?.citation ?? "",
          efValue: gridEmission.value, efUnit: gridEmission.unit, efCategory: "GRID_EF",
          noDataAvailable: false, highUncertainty: false,
        }));
      }
    }

    const result = calculateTier2({
      bomItems: input.bomItems,
      finalBomItems,
      allocationDriver: input.allocationDriver,
      orderSpecificMetric: input.orderSpecificMetric,
      factoryTotalMetric: input.factoryTotalMetric,
      supplierTotalEnergyEmissions: input.supplierTotalEnergyEmissions,
      orderMachineHours: input.orderMachineHours,
      machineKwRating: input.machineKwRating,
      localGridEmissionFactor: localGridEmissionFactor,
    });
    emissionsKgCO2e = result.emissionsKgCO2e;
    tierBreakdown = { material: result.materialEmissions, energy: result.energyEmissions };

    for (const item of finalBomItems) {
      const overrideKey = `bom-${input.proxyBom}-${item.materialName.toLowerCase().replace(/\s+/g, "-")}`;
      efSummary.push({
        key: overrideKey,
        label: item.materialName,
        value: item.materialEmissionFactor,
        unit: "kgCO2e/kg",
        source: ef && overrideKey in ef ? "overridden" : item.proxyGenerated ? "proxy_bom" : "user",
      });
    }

    if (localGridEmissionFactor > 0) {
      efSummary.push({
        key: "grid-ef",
        label: "Local Grid Emission Factor",
        value: localGridEmissionFactor,
        unit: "kgCO2e/kWh",
        source: input.localGridEmissionFactor > 0 ? "user" : "ef_library",
      });
    }
  }

  if (input.tier === "TIER_3") {
    const result = calculateTier3({
      tier3Method: input.tier3Method,
      quantityPurchased,
      industryEmissionFactor: input.industryEmissionFactor,
      bomItems: input.bomItems,
      genericProcessingFactor: input.genericProcessingFactor,
    });
    emissionsKgCO2e = result.emissionsKgCO2e;
    tierBreakdown = result.breakdown;

    efSummary.push({
      key: "industry-ef",
      label: "Industry Emission Factor",
      value: input.industryEmissionFactor,
      unit: "kgCO2e/unit",
      source: "user",
    });
  }

  if (input.tier === "TIER_4") {
    let eeioEmissionFactor = input.eeioEmissionFactor;
    if (!eeioEmissionFactor || eeioEmissionFactor <= 0) {
      const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: input.itemCategory || "BUSINESS_SERVICES", region: "GLOBAL" });
      if (eeioEmission) {
        eeioEmissionFactor = eeioEmission.value;
        efMetadataList.push(buildEfMetadata({
          efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
          efYear: eeioEmission.metadata?.publishedYear ?? 2025,
          efCitation: eeioEmission.metadata?.citation ?? "",
          efValue: eeioEmission.value, efUnit: eeioEmission.unit, efCategory: "EEIO",
          noDataAvailable: false, highUncertainty: true,
        }));
      }
    }

    const result = calculateTier4(
      input.totalSpendAmount,
      input.inflationAdjustmentRate,
      eeioEmissionFactor || 0
    );
    emissionsKgCO2e = result.emissionsKgCO2e;
    tierBreakdown = { adjustedSpendTimesEEIO: result.emissionsKgCO2e };

    efSummary.push({
      key: "eeio-ef",
      label: "EEIO Emission Factor",
      value: eeioEmissionFactor || 0,
      unit: "kgCO2e/USD",
      source: input.eeioEmissionFactor > 0 ? "user" : "ef_library",
    });
  }

  return {
    emissionsKgCO2e,
    finalBomItems,
    hardBlock: null,
    tierBreakdown,
    normalized,
    efSummary,
    efMetadata: efMetadataList.length > 0 ? efMetadataList : undefined,
  };
}
