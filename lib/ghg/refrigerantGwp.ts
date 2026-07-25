export type RefrigerantInfo = {
  code: string;
  name: string;
  gwp: number;
  class: string;
};

export const REFRIGERANT_GWP_DATABASE: RefrigerantInfo[] = [
  { code: "R-22", name: "Chlorodifluoromethane (HCFC-22)", gwp: 1810, class: "HCFC" },
  { code: "R-134a", name: "1,1,1,2-Tetrafluoroethane (HFC-134a)", gwp: 1530, class: "HFC" },
  { code: "R-410A", name: "R-410A (HFC-32 / HFC-125 blend)", gwp: 2256, class: "HFC" },
  { code: "R-404A", name: "R-404A (HFC blend)", gwp: 3943, class: "HFC" },
  { code: "R-407C", name: "R-407C (HFC blend)", gwp: 1774, class: "HFC" },
  { code: "R-32", name: "Difluoromethane (HFC-32)", gwp: 771, class: "HFC" },
  { code: "R-290", name: "Propane (HC-290)", gwp: 3, class: "Natural" },
  { code: "R-744", name: "Carbon Dioxide (CO₂)", gwp: 1, class: "Natural" },
  { code: "R-717", name: "Ammonia (NH₃)", gwp: 0, class: "Natural" },
  { code: "R-123", name: "2,2-Dichloro-1,1,1-trifluoroethane (HCFC-123)", gwp: 79, class: "HCFC" },
  { code: "R-245fa", name: "1,1,1,3,3-Pentafluoropropane (HFC-245fa)", gwp: 1030, class: "HFC" },
  { code: "R-507", name: "R-507 (HFC blend)", gwp: 3985, class: "HFC" },
  { code: "R-600a", name: "Isobutane (HC-600a)", gwp: 3, class: "Natural" },
  { code: "R-1234yf", name: "2,3,3,3-Tetrafluoropropene (HFO-1234yf)", gwp: 4, class: "HFO" },
  { code: "R-452A", name: "R-452A (HFC blend)", gwp: 2140, class: "HFC" },
  { code: "R-448A", name: "R-448A (HFC blend)", gwp: 1387, class: "HFC" },
  { code: "R-449A", name: "R-449A (HFC blend)", gwp: 1397, class: "HFC" },
  { code: "R-513A", name: "R-513A (HFC/HFO blend)", gwp: 631, class: "HFO" },
];

export const REFRIGERANT_CODES = REFRIGERANT_GWP_DATABASE.map((r) => r.code);

export function getGwpFactor(refrigerantCode: string): number {
  const found = REFRIGERANT_GWP_DATABASE.find(
    (r) => r.code.toLowerCase() === refrigerantCode.toLowerCase()
  );
  return found?.gwp ?? 0;
}

export function getRefrigerantInfo(refrigerantCode: string): RefrigerantInfo | null {
  return REFRIGERANT_GWP_DATABASE.find(
    (r) => r.code.toLowerCase() === refrigerantCode.toLowerCase()
  ) ?? null;
}

export type EquipmentCategory = {
  code: string;
  label: string;
  defaultLeakRate: number;
};

export const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
  { code: "COMMERCIAL_AC", label: "Commercial AC", defaultLeakRate: 0.10 },
  { code: "RESIDENTIAL_AC", label: "Residential AC", defaultLeakRate: 0.05 },
  { code: "COMMERCIAL_REFRIGERATION", label: "Commercial Refrigeration", defaultLeakRate: 0.15 },
  { code: "TRANSPORT_REFRIGERATION", label: "Transport Refrigeration", defaultLeakRate: 0.20 },
  { code: "INDUSTRIAL_REFRIGERATION", label: "Industrial Refrigeration", defaultLeakRate: 0.12 },
  { code: "CHILLERS", label: "Chillers", defaultLeakRate: 0.08 },
  { code: "DOMESTIC_FRIDGE", label: "Domestic Fridge", defaultLeakRate: 0.03 },
];

export const EQUIPMENT_CATEGORY_OPTIONS = EQUIPMENT_CATEGORIES.map((c) => ({
  code: c.code,
  label: c.label,
}));

export function getEquipmentCategory(code: string): EquipmentCategory | null {
  return EQUIPMENT_CATEGORIES.find((c) => c.code === code) ?? null;
}
