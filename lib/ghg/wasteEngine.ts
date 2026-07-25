import { efService } from "@/lib/ghg/ef-service";

export type WasteModule = "SOLID_WASTE" | "WASTEWATER";
export type SolidTier = "TIER_1" | "TIER_2A" | "TIER_2B" | "TIER_3";
export type WastewaterTier = "TIER_1" | "TIER_2" | "TIER_3";
export type RoutingDestination = "SCOPE_3_CAT_5";

export type WasteCategory =
  | "GENERAL_WASTE" | "RECYCLING" | "ORGANICS" | "E_WASTE" | "HAZARDOUS" | "OTHER";

export type TreatmentMethod =
  | "LANDFILL" | "RECYCLED" | "COMPOSTED"
  | "INCINERATED_NO_ENERGY" | "INCINERATED_WITH_ENERGY" | "REUSED";

export type TransportMode = "ROAD" | "RAIL" | "WATER";

export type TreatmentType = "MUNICIPAL" | "ONSITE";
export type EffluentType = "STANDARD_SEWAGE" | "INDUSTRIAL_TRADE_WASTE";

// ─── Solid Waste Inputs ───────────────────────────

export type SolidTier1Input = {
  collectionPeriod: string;
  providerName: string;
  providerReportedCO2e: number;
  providerReportedBiogenicCO2: number;
  methodologyUrl: string;
};

export type SolidTier2AInput = {
  wasteCategory: WasteCategory;
  weightKg: number;
  treatmentMethod: TreatmentMethod;
  transportDistanceKm: number;
  transportMode: TransportMode;
};

export type SolidTier2BInput = {
  wasteCategory: WasteCategory;
  binVolumeLiters: number;
  numberOfBins: number;
  collectionFrequencyPerYear: number;
  averagePercentFull: number;
  treatmentMethod: TreatmentMethod;
  transportDistanceKm: number;
  transportMode: TransportMode;
};

export type SolidTier3Input = {
  spendAmount: number;
  currency: string;
  collectionPeriod: string;
};

export type SolidWasteInput = {
  module: "SOLID_WASTE";
  tier: SolidTier;
  monthsActive: number;
  efOverrides?: Record<string, number>;
  tier1?: SolidTier1Input;
  tier2a?: SolidTier2AInput;
  tier2b?: SolidTier2BInput;
  tier3?: SolidTier3Input;
};

// ─── Wastewater Inputs ────────────────────────────

export type WastewaterTier1Input = {
  collectionPeriod: string;
  providerName: string;
  providerReportedCO2e: number;
  evidenceUrl: string;
};

export type WastewaterTier2Input = {
  volumeKL: number;
  treatmentType: TreatmentType;
  effluentType: EffluentType;
  codMgPerLiter?: number;
};

export type WastewaterTier3Input = {
  spendAmount: number;
  currency: string;
  collectionPeriod: string;
};

export type WastewaterInput = {
  module: "WASTEWATER";
  tier: WastewaterTier;
  monthsActive: number;
  efOverrides?: Record<string, number>;
  tier1?: WastewaterTier1Input;
  tier2?: WastewaterTier2Input;
  tier3?: WastewaterTier3Input;
};

export type WasteInput = SolidWasteInput | WastewaterInput;

// ─── Result Types ─────────────────────────────────

export type SolidTier1Result = {
  scope3CO2e: number;
  biogenicCO2: number;
  metadata: any;
};

export type SolidTier2AResult = {
  scope3CO2e: number;
  transportEmissions: number;
  treatmentEmissions: number;
  biogenicCO2: number;
  estimatedWeightKg: number;
  metadata: any;
};

export type SolidTier2BResult = {
  scope3CO2e: number;
  estimatedWeightKg: number;
  transportEmissions: number;
  treatmentEmissions: number;
  biogenicCO2: number;
  metadata: any;
};

export type SolidTier3Result = {
  scope3CO2e: number;
  deflatedSpend: number;
  eeioFactor: number;
  highUncertainty: boolean;
  metadata: any;
};

export type WastewaterTier1Result = {
  scope3CO2e: number;
  metadata: any;
};

export type WastewaterTier2Result = {
  scope3CO2e: number;
  methaneEmissions: number;
  metadata: any;
};

export type WastewaterTier3Result = {
  scope3CO2e: number;
  deflatedSpend: number;
  eeioFactor: number;
  highUncertainty: boolean;
  metadata: any;
};

export type WasteResult = {
  routingDestination: RoutingDestination;
  module: WasteModule;
  tier: string;
  scope3CO2e: number;
  biogenicCO2: number;
  monthsActive: number;
  prorationMultiplier: number;
  solidTier1Result?: SolidTier1Result;
  solidTier2AResult?: SolidTier2AResult;
  solidTier2BResult?: SolidTier2BResult;
  solidTier3Result?: SolidTier3Result;
  wastewaterTier1Result?: WastewaterTier1Result;
  wastewaterTier2Result?: WastewaterTier2Result;
  wastewaterTier3Result?: WastewaterTier3Result;
  metadata: any;
};

// ════════════════════════════════════════════════════
//  CONSTANTS (hardcoded fallbacks)
// ════════════════════════════════════════════════════

const FREIGHT_EF: Record<TransportMode, number> = {
  ROAD: 0.00092,
  RAIL: 0.00035,
  WATER: 0.00015,
};

const TREATMENT_EF: Record<TreatmentMethod, number> = {
  LANDFILL: 0.5,
  RECYCLED: 0,
  COMPOSTED: 0.1,
  INCINERATED_NO_ENERGY: 0.7,
  INCINERATED_WITH_ENERGY: 0.3,
  REUSED: 0,
};

const MATERIAL_BIOGENIC_EF: Record<WasteCategory, number> = {
  GENERAL_WASTE: 0,
  RECYCLING: 0,
  ORGANICS: 0.25,
  E_WASTE: 0,
  HAZARDOUS: 0,
  OTHER: 0,
};

const DENSITY_FACTOR: Record<WasteCategory, number> = {
  GENERAL_WASTE: 0.15,
  RECYCLING: 0.06,
  ORGANICS: 0.25,
  E_WASTE: 0.10,
  HAZARDOUS: 0.20,
  OTHER: 0.12,
};

const DEFAULT_TRANSPORT_DISTANCE_KM = 50;

const WASTEWATER_TREATMENT_EF = 0.00035;

const METHANE_CORRECTION_FACTOR: Record<TreatmentType, number> = {
  MUNICIPAL: 0.3,
  ONSITE: 0.1,
};

const METHANE_GWP = 28;
const MAX_CH4_PER_KG_COD = 0.25;

const EEIO_WASTE_MANAGEMENT = 0.00035;
const EEIO_WATER_SEWER = 0.00025;

const INFLATION_INDICES: Record<string, number> = {
  "2026": 0.85, "2025": 0.88, "2024": 0.92, "2023": 0.96,
  "2022": 1.00, "2021": 1.04, "2020": 1.07,
};

// ════════════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════════════

function prorationMultiplier(monthsActive: number): number {
  return Math.max(0, Math.min(12, monthsActive)) / 12;
}

function deflateToBaseYear(amount: number, spendYear: number): number {
  return amount * (INFLATION_INDICES[String(spendYear)] || 0.85);
}

async function getFreightEF(mode: TransportMode, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.[`FREIGHT_${mode}_TCO2E_PER_TONNE_KM`] ?? efOverrides?.["FREIGHT_TCO2E_PER_TONNE_KM"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "TRANSPORT_MODE", subcategory: mode, region: "GLOBAL", gas: "CO2e" });
  return factor?.value ?? FREIGHT_EF[mode];
}

async function getTreatmentEF(method: TreatmentMethod, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["TREATMENT_TCO2E_PER_TONNE"] ?? efOverrides?.["TREATMENT"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "TREATMENT", subcategory: method, region: "GLOBAL", gas: "CO2e" });
  return factor?.value ?? TREATMENT_EF[method];
}

async function getBiogenicEF(category: WasteCategory, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["BIOGENIC_EF"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "BIOLOGICAL_TREATMENT", subcategory: category, region: "GLOBAL", gas: "CO2" });
  return factor?.value ?? (MATERIAL_BIOGENIC_EF[category] || 0);
}

async function getDensityFactor(category: WasteCategory, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["DENSITY_FACTOR"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "WASTE_MATERIAL", subcategory: category, region: "GLOBAL", gas: "ALL" });
  return factor?.value ?? (DENSITY_FACTOR[category] || 0.12);
}

async function calcTransport(weightKg: number, distanceKm: number, mode: TransportMode, efOverrides?: Record<string, number>): Promise<number> {
  const distance = distanceKm > 0 ? distanceKm : DEFAULT_TRANSPORT_DISTANCE_KM;
  const ef = await getFreightEF(mode, efOverrides);
  return (weightKg / 1000) * distance * ef;
}

async function calcTreatment(weightKg: number, method: TreatmentMethod, efOverrides?: Record<string, number>): Promise<number> {
  const ef = await getTreatmentEF(method, efOverrides);
  return (weightKg / 1000) * ef;
}

async function calcBiogenic(weightKg: number, category: WasteCategory, efOverrides?: Record<string, number>): Promise<number> {
  const ef = await getBiogenicEF(category, efOverrides);
  return (weightKg / 1000) * ef;
}

// ════════════════════════════════════════════════════
//  SOLID WASTE TIER CALCULATORS
// ════════════════════════════════════════════════════

export function calculateSolidTier1(input: SolidTier1Input): SolidTier1Result {
  const scope3CO2e = input.providerReportedCO2e || 0;
  const biogenicCO2 = input.providerReportedBiogenicCO2 || 0;

  return {
    scope3CO2e,
    biogenicCO2,
    metadata: {
      collectionPeriod: input.collectionPeriod,
      providerName: input.providerName,
      methodologyUrl: input.methodologyUrl,
      providerReportedCO2e: scope3CO2e,
      providerReportedBiogenicCO2: biogenicCO2,
    },
  };
}

export async function calculateSolidTier2A(
  input: SolidTier2AInput,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<SolidTier2AResult> {
  const pr = prorationMultiplier(monthsActive);
  const weight = input.weightKg || 0;
  const [transport, treatment, biogenic] = await Promise.all([
    calcTransport(weight, input.transportDistanceKm, input.transportMode, efOverrides),
    calcTreatment(weight, input.treatmentMethod, efOverrides),
    calcBiogenic(weight, input.wasteCategory, efOverrides),
  ]);

  const transportPr = transport * pr;
  const treatmentPr = treatment * pr;
  const scope3 = transportPr + treatmentPr;

  const [treatmentEf, freightEf, biogenicEf] = await Promise.all([
    getTreatmentEF(input.treatmentMethod, efOverrides),
    getFreightEF(input.transportMode, efOverrides),
    getBiogenicEF(input.wasteCategory, efOverrides),
  ]);

  return {
    scope3CO2e: scope3,
    transportEmissions: transportPr,
    treatmentEmissions: treatmentPr,
    biogenicCO2: biogenic,
    estimatedWeightKg: weight,
    metadata: {
      wasteCategory: input.wasteCategory,
      treatmentMethod: input.treatmentMethod,
      transportDistanceKm: input.transportDistanceKm > 0 ? input.transportDistanceKm : DEFAULT_TRANSPORT_DISTANCE_KM,
      transportMode: input.transportMode,
      weightKg: weight,
      prorationMultiplier: pr,
      treatmentEF: treatmentEf,
      freightEF: freightEf,
      biogenicEF: biogenicEf,
    },
  };
}

export async function calculateSolidTier2B(
  input: SolidTier2BInput,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<SolidTier2BResult> {
  const pr = prorationMultiplier(monthsActive);
  const density = await getDensityFactor(input.wasteCategory, efOverrides);
  const pct = (input.averagePercentFull || 100) / 100;
  const estimatedWeightKg =
    (input.binVolumeLiters || 0) *
    (input.numberOfBins || 0) *
    (input.collectionFrequencyPerYear || 0) *
    pct *
    density;

  const [transport, treatment, biogenic] = await Promise.all([
    calcTransport(estimatedWeightKg, input.transportDistanceKm, input.transportMode, efOverrides),
    calcTreatment(estimatedWeightKg, input.treatmentMethod, efOverrides),
    calcBiogenic(estimatedWeightKg, input.wasteCategory, efOverrides),
  ]);

  const transportPr = transport * pr;
  const treatmentPr = treatment * pr;
  const scope3 = transportPr + treatmentPr;

  const [treatmentEf, freightEf, biogenicEf] = await Promise.all([
    getTreatmentEF(input.treatmentMethod, efOverrides),
    getFreightEF(input.transportMode, efOverrides),
    getBiogenicEF(input.wasteCategory, efOverrides),
  ]);

  return {
    scope3CO2e: scope3,
    estimatedWeightKg,
    transportEmissions: transportPr,
    treatmentEmissions: treatmentPr,
    biogenicCO2: biogenic,
    metadata: {
      wasteCategory: input.wasteCategory,
      treatmentMethod: input.treatmentMethod,
      transportDistanceKm: input.transportDistanceKm > 0 ? input.transportDistanceKm : DEFAULT_TRANSPORT_DISTANCE_KM,
      transportMode: input.transportMode,
      binVolumeLiters: input.binVolumeLiters,
      numberOfBins: input.numberOfBins,
      collectionFrequencyPerYear: input.collectionFrequencyPerYear,
      averagePercentFull: input.averagePercentFull,
      densityFactor: density,
      estimatedWeightKg,
      prorationMultiplier: pr,
      treatmentEF: treatmentEf,
      freightEF: freightEf,
      biogenicEF: biogenicEf,
    },
  };
}

export async function calculateSolidTier3(
  input: SolidTier3Input,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<SolidTier3Result> {
  const pr = prorationMultiplier(monthsActive);
  const deflatedSpend = deflateToBaseYear(input.spendAmount || 0, 2026);

  const factor = await efService.getFactor({ category: "EEIO", subcategory: "WASTE_MANAGEMENT", region: "GLOBAL", gas: "CO2e" });
  const eeioFactor = efOverrides?.["EEIO_WASTE"] ?? efOverrides?.["EEIO"] ?? factor?.value ?? EEIO_WASTE_MANAGEMENT;

  const scope3CO2e = deflatedSpend * eeioFactor * pr;

  return {
    scope3CO2e,
    deflatedSpend,
    eeioFactor,
    highUncertainty: true,
    metadata: {
      spendAmount: input.spendAmount,
      currency: input.currency,
      collectionPeriod: input.collectionPeriod,
      deflatedSpend,
      eeioFactor,
      prorationMultiplier: pr,
      highUncertainty: true,
      efSource: factor?.source ?? "hardcoded_fallback",
    },
  };
}

// ════════════════════════════════════════════════════
//  WASTEWATER TIER CALCULATORS
// ════════════════════════════════════════════════════

export function calculateWastewaterTier1(input: WastewaterTier1Input): WastewaterTier1Result {
  const scope3CO2e = input.providerReportedCO2e || 0;

  return {
    scope3CO2e,
    metadata: {
      collectionPeriod: input.collectionPeriod,
      providerName: input.providerName,
      evidenceUrl: input.evidenceUrl,
      providerReportedCO2e: scope3CO2e,
    },
  };
}

export async function calculateWastewaterTier2(
  input: WastewaterTier2Input,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<WastewaterTier2Result> {
  const pr = prorationMultiplier(monthsActive);
  const volume = input.volumeKL || 0;

  const [wwEf, mcfFactor, gwpFactor] = await Promise.all([
    efService.getFactor({ category: "WASTEWATER", subcategory: "STANDARD_TREATMENT", region: "GLOBAL", gas: "CO2e" }),
    efService.getFactor({ category: "WASTEWATER", subcategory: input.treatmentType, region: "GLOBAL", gas: "CH4" }),
    efService.getFactor({ category: "GWP", subcategory: "CH4_AR5", region: "GLOBAL", gas: "CH4" }),
  ]);

  const wastewaterEf = efOverrides?.["WASTEWATER_TCO2E_PER_KL"] ?? efOverrides?.["WASTEWATER"] ?? wwEf?.value ?? WASTEWATER_TREATMENT_EF;
  const mcf = efOverrides?.["METHANE_CORRECTION_FACTOR"] ?? mcfFactor?.value ?? METHANE_CORRECTION_FACTOR[input.treatmentType];
  const methaneGwp = efOverrides?.["METHANE_GWP"] ?? gwpFactor?.value ?? METHANE_GWP;

  let scope3CO2e = 0;
  let methaneEmissions = 0;

  if (input.effluentType === "INDUSTRIAL_TRADE_WASTE" && input.codMgPerLiter !== undefined) {
    const codKgPerM3 = input.codMgPerLiter * 0.001;
    methaneEmissions =
      volume * codKgPerM3 * mcf * MAX_CH4_PER_KG_COD * methaneGwp / 1000;
    scope3CO2e = methaneEmissions * pr;
  } else {
    scope3CO2e = volume * wastewaterEf * pr;
  }

  return {
    scope3CO2e,
    methaneEmissions,
    metadata: {
      volumeKL: volume,
      treatmentType: input.treatmentType,
      effluentType: input.effluentType,
      codMgPerLiter: input.codMgPerLiter,
      methaneCorrectionFactor: mcf,
      methaneGWP: methaneGwp,
      maxCH4PerKgCOD: MAX_CH4_PER_KG_COD,
      methaneEmissions,
      wastewaterTreatmentEF: wastewaterEf,
      prorationMultiplier: pr,
      efSource: wwEf?.source ?? mcfFactor?.source ?? "hardcoded_fallback",
    },
  };
}

export async function calculateWastewaterTier3(
  input: WastewaterTier3Input,
  monthsActive: number,
  efOverrides?: Record<string, number>,
): Promise<WastewaterTier3Result> {
  const pr = prorationMultiplier(monthsActive);
  const deflatedSpend = deflateToBaseYear(input.spendAmount || 0, 2026);

  const factor = await efService.getFactor({ category: "EEIO", subcategory: "WATER_SEWER", region: "GLOBAL", gas: "CO2e" });
  const eeioFactor = efOverrides?.["EEIO_WATER_SEWER"] ?? efOverrides?.["EEIO"] ?? factor?.value ?? EEIO_WATER_SEWER;

  const scope3CO2e = deflatedSpend * eeioFactor * pr;

  return {
    scope3CO2e,
    deflatedSpend,
    eeioFactor,
    highUncertainty: true,
    metadata: {
      spendAmount: input.spendAmount,
      currency: input.currency,
      collectionPeriod: input.collectionPeriod,
      deflatedSpend,
      eeioFactor,
      prorationMultiplier: pr,
      highUncertainty: true,
      efSource: factor?.source ?? "hardcoded_fallback",
    },
  };
}

// ════════════════════════════════════════════════════
//  MAIN ORCHESTRATOR
// ════════════════════════════════════════════════════

export async function calculateWaste(input: WasteInput): Promise<WasteResult> {
  const dest: RoutingDestination = "SCOPE_3_CAT_5";
  const pr = prorationMultiplier(input.monthsActive);

  let scope3CO2e = 0;
  let biogenicCO2 = 0;

  let solidTier1Result: SolidTier1Result | undefined;
  let solidTier2AResult: SolidTier2AResult | undefined;
  let solidTier2BResult: SolidTier2BResult | undefined;
  let solidTier3Result: SolidTier3Result | undefined;
  let wastewaterTier1Result: WastewaterTier1Result | undefined;
  let wastewaterTier2Result: WastewaterTier2Result | undefined;
  let wastewaterTier3Result: WastewaterTier3Result | undefined;

  const metadata: any = {
    module: input.module,
    routingDestination: dest,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
  };

  if (input.module === "SOLID_WASTE") {
    if (input.tier === "TIER_1" && input.tier1) {
      solidTier1Result = calculateSolidTier1(input.tier1);
      scope3CO2e = solidTier1Result.scope3CO2e;
      biogenicCO2 = solidTier1Result.biogenicCO2;
      metadata.tier1 = solidTier1Result.metadata;
    }

    if (input.tier === "TIER_2A" && input.tier2a) {
      solidTier2AResult = await calculateSolidTier2A(input.tier2a, input.monthsActive, input.efOverrides);
      scope3CO2e = solidTier2AResult.scope3CO2e;
      biogenicCO2 = solidTier2AResult.biogenicCO2;
      metadata.tier2a = solidTier2AResult.metadata;
    }

    if (input.tier === "TIER_2B" && input.tier2b) {
      solidTier2BResult = await calculateSolidTier2B(input.tier2b, input.monthsActive, input.efOverrides);
      scope3CO2e = solidTier2BResult.scope3CO2e;
      biogenicCO2 = solidTier2BResult.biogenicCO2;
      metadata.tier2b = solidTier2BResult.metadata;
    }

    if (input.tier === "TIER_3" && input.tier3) {
      solidTier3Result = await calculateSolidTier3(input.tier3, input.monthsActive, input.efOverrides);
      scope3CO2e = solidTier3Result.scope3CO2e;
      metadata.tier3 = solidTier3Result.metadata;
    }
  }

  if (input.module === "WASTEWATER") {
    if (input.tier === "TIER_1" && input.tier1) {
      wastewaterTier1Result = calculateWastewaterTier1(input.tier1);
      scope3CO2e = wastewaterTier1Result.scope3CO2e;
      metadata.tier1 = wastewaterTier1Result.metadata;
    }

    if (input.tier === "TIER_2" && input.tier2) {
      wastewaterTier2Result = await calculateWastewaterTier2(input.tier2, input.monthsActive, input.efOverrides);
      scope3CO2e = wastewaterTier2Result.scope3CO2e;
      metadata.tier2 = wastewaterTier2Result.metadata;
    }

    if (input.tier === "TIER_3" && input.tier3) {
      wastewaterTier3Result = await calculateWastewaterTier3(input.tier3, input.monthsActive, input.efOverrides);
      scope3CO2e = wastewaterTier3Result.scope3CO2e;
      metadata.tier3 = wastewaterTier3Result.metadata;
    }
  }

  return {
    routingDestination: dest,
    module: input.module,
    tier: input.tier,
    scope3CO2e,
    biogenicCO2,
    monthsActive: input.monthsActive,
    prorationMultiplier: pr,
    solidTier1Result,
    solidTier2AResult,
    solidTier2BResult,
    solidTier3Result,
    wastewaterTier1Result,
    wastewaterTier2Result,
    wastewaterTier3Result,
    metadata,
  };
}
