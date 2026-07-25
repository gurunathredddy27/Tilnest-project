const UNIT_CONVERSIONS: Record<string, number> = {
  kWh: 1,
  MWh: 1000,
  GJ: 277.78,
  MJ: 0.27778,
  L: 10.7,
};

export function normalizeEnergyUnit(quantity: number, unit: string): number {
  const factor = UNIT_CONVERSIONS[unit] ?? 1;
  return quantity * factor;
}
