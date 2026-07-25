export const UNIT_CONVERSION: Record<string, number> = {
  kg: 1,
  g: 0.001,
  lb: 0.453592,
  liter: 0.001,
  gallon: 0.00378541,
  kWh: 1,
  MWh: 1000,
  km: 1,
  mile: 1.60934,
};

export const TRANSPORT_MODE_LABELS: Record<string, string> = {
  ROAD: "Road",
  SEA: "Sea",
  AIR: "Air",
};

export const TRANSPORT_MODE_EF: Record<string, number> = {
  ROAD: 0.062,
  SEA: 0.003,
  AIR: 0.512,
};
