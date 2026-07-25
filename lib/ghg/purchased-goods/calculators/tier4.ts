export function calculateTier4(
  totalSpendAmount: number,
  inflationAdjustmentRate: number,
  eeioEmissionFactor: number
): { emissionsKgCO2e: number; adjustedSpend: number } {
  const adjustedSpend =
    Number(totalSpendAmount || 0) *
    Number(inflationAdjustmentRate || 1);

  const emissionsKgCO2e =
    adjustedSpend * Number(eeioEmissionFactor || 0);

  return { emissionsKgCO2e, adjustedSpend };
}
