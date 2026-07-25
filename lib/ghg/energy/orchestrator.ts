import type { EnergyInput, EnergyResult } from "./types";
import { calculateProration } from "./calculators/proration";
import { calculateCBPS } from "./calculators/cbps";
import { spendToVolume } from "./calculators/spendToVolume";
import { calculateEmissions } from "./calculators/emissions";
import { calculateScope3 } from "./calculators/scope3";
import { normalizeEnergyUnit } from "./calculators/normalizeUnit";

export async function calculateEnergy(input: EnergyInput): Promise<EnergyResult> {
  // Normalize quantity to kWh
  const normalizedQty = normalizeEnergyUnit(input.quantity || 0, input.unit || "kWh");

  const proration = calculateProration(
    input.billingStartDate,
    input.billingEndDate,
    input.financialYear
  );

  let quantity = 0;
  let estimatedQuantity = 0;
  let uncertaintyLevel = "LOW";
  let cbps: EnergyResult["cbps"];

  // TIER 4 — Spend-to-Volume
  if (input.tier === "TIER_4" && input.financialSpend) {
    const result = spendToVolume(input.financialSpend, input.energyType);
    estimatedQuantity = result.estimatedQuantity;
    quantity = estimatedQuantity;
    uncertaintyLevel = "HIGH";
  }

  // TIER 3 — CBPS Building Estimator
  if (input.tier === "TIER_3" && input.facilityPostcode && input.buildingType) {
    const cbpsResult = calculateCBPS(
      input.facilityPostcode,
      input.buildingType,
      input.floorArea || 0,
      input.gasFloorArea || 0
    );
    const totalEstimate = cbpsResult.electricityEstimate + cbpsResult.gasEstimate;
    estimatedQuantity = totalEstimate;
    quantity = totalEstimate;
    uncertaintyLevel = "MEDIUM";
    cbps = cbpsResult;
  }

  // TIER 2 — Metered
  if (input.tier === "TIER_2") {
    quantity = normalizedQty;
  }

  // TIER 1 — Supplier Specific
  if (input.tier === "TIER_1") {
    quantity = normalizedQty;
  }

  // Calculate emissions (pre-proration)
  const raw = await calculateEmissions(
    quantity,
    input.energyType,
    input.supplierEmissionFactor,
    input.gridAverageFactor,
    input.emissionFactor,
    input.tier,
    input.efOverrides
  );

  // Apply proration factor
  const emissionsKgCO2e = raw.emissionsKgCO2e * proration.factor;
  const marketBasedEmissions = raw.marketBasedEmissions * proration.factor;
  const locationBasedEmissions = raw.locationBasedEmissions * proration.factor;

  // Scope 3.3 Auto-Trigger
  const scope3 = await calculateScope3(emissionsKgCO2e, input.energyType, input.efOverrides);

  return {
    quantity,
    estimatedQuantity,
    emissionsKgCO2e,
    marketBasedEmissions,
    locationBasedEmissions,
    scope3WTT: scope3.scope3WTT,
    scope3TnD: scope3.scope3TnD,
    totalScope3: scope3.totalScope3,
    uncertaintyLevel,
    proration,
    cbps,
  };
}
