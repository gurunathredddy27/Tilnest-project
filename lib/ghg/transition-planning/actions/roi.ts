import type { TransitionAction } from "../types";

export function computeActionROI(action: TransitionAction): {
  netSavings: number;
  paybackPeriod: number;
} {
  const netSavings = action.expectedEnergySavingsKwh * action.currentUtilityRate;
  const paybackPeriod = netSavings > 0 ? action.capitalInvestment / netSavings : Infinity;
  return { netSavings, paybackPeriod };
}
