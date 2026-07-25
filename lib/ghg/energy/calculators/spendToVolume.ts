import { REGIONAL_AVERAGE_PRICE } from "../constants";
import type { EnergyType } from "../types";

export function spendToVolume(
  financialSpend: number,
  energyType: EnergyType
): { estimatedQuantity: number; regionalPriceUsed: number } {
  const regionalPrice = REGIONAL_AVERAGE_PRICE[energyType] ?? 25;
  return {
    estimatedQuantity: financialSpend / regionalPrice,
    regionalPriceUsed: regionalPrice,
  };
}
