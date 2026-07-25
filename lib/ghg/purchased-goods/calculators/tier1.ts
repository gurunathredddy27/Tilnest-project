export function calculateTier1(
  quantityPurchased: number,
  supplierEmissionFactor: number
): { emissionsKgCO2e: number } {
  const emissionsKgCO2e = quantityPurchased * supplierEmissionFactor;
  return { emissionsKgCO2e };
}
