import type { BomItem, AllocationDriver } from "../types";

export interface Tier2Input {
  bomItems: BomItem[];
  finalBomItems: BomItem[];
  allocationDriver: AllocationDriver;
  orderSpecificMetric: number;
  factoryTotalMetric: number;
  supplierTotalEnergyEmissions: number;
  orderMachineHours: number;
  machineKwRating: number;
  localGridEmissionFactor: number;
}

export function calculateTier2(input: Tier2Input): {
  emissionsKgCO2e: number;
  materialEmissions: number;
  energyEmissions: number;
} {
  const items = input.finalBomItems.length > 0 ? input.finalBomItems : input.bomItems;

  const materialEmissions = Array.isArray(items)
    ? items.reduce(
        (total: number, item: BomItem) =>
          total +
          Number(item.materialWeightKg || 0) *
            Number(item.materialEmissionFactor || 0),
        0
      )
    : 0;

  let energyEmissions = 0;

  if (input.allocationDriver === "DIRECT_MACHINE_ENERGY") {
    energyEmissions =
      Number(input.orderMachineHours || 0) *
      Number(input.machineKwRating || 0) *
      Number(input.localGridEmissionFactor || 0);
  } else if (
    input.orderSpecificMetric &&
    input.factoryTotalMetric &&
    input.supplierTotalEnergyEmissions
  ) {
    const allocationPercentage =
      Number(input.orderSpecificMetric) /
      Number(input.factoryTotalMetric);

    energyEmissions =
      allocationPercentage *
      Number(input.supplierTotalEnergyEmissions);
  }

  return {
    emissionsKgCO2e: materialEmissions + energyEmissions,
    materialEmissions,
    energyEmissions,
  };
}
