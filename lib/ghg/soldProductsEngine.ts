import { efService } from "./ef-service";
import { buildEfMetadata, type EfMetadata } from "./ef-metadata";

export type ClassificationAnswers = {
  isIntermediate: boolean;
  energyType: "CONSUMES_POWER" | "FUGITIVE_GASES" | "COMBUSTED_FUEL" | "NONE";
  indirectEnergy: boolean;
  isPhysicalProduct: boolean;
};

export type Cat10Input = {
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  tier1EnergyConsumed?: number;
  tier1GridFactor?: number;
  tier1AllocationPct?: number;
  evidenceUrl?: string;
  facilityLocation?: string;
  tier2MassSold?: number;
  tier2IndustryFactor?: number;
  tier2ProcessType?: string;
  tier3Revenue?: number;
  tier3EeioFactor?: number;
  tier3Sector?: string;
  currency?: string;
  inflationAdjustmentRate?: number;
};

export type Cat11Input = {
  pathway: "A" | "B" | "C" | "D";
  unitsSold: number;
  // Pathway A
  pathwayATier?: "TIER_1" | "TIER_2";
  meteredKwh?: number;
  activeHoursPerDay?: number;
  activeKW?: number;
  standbyHoursPerDay?: number;
  standbyKW?: number;
  operatingDaysPerYear?: number;
  lifespanYears?: number;
  gridFactor?: number;
  // Pathway B
  gasType?: string;
  gasCapacityKg?: number;
  annualLeakRate?: number;
  gwpFactor?: number;
  // Pathway C
  fuelType?: string;
  volumeSold?: number;
  combustionFactor?: number;
  // Pathway D
  avgEnergyPerAction?: number;
  actionsOverLifespan?: number;
};

export type Cat12Input = {
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  productMassKg: number;
  packagingMassKg: number;
  avgTransportKm: number;
  freightTruckFactor?: number;
  unitsRecovered?: number;
  recyclingFacilityFactor?: number;
  evidenceUrl?: string;
  unitsSold: number;
  bomMaterials?: { name: string; massKg: number; disposalFactor: number }[];
  packagingBom?: { name: string; massKg: number; disposalFactor: number }[];
  regionalSplit?: { landfill: number; incineration: number; recycling: number };
};

export async function calculateCategory10(input: Cat10Input, efOverrides?: Record<string, number>): Promise<{
  scope3CO2e: number;
  metadata: any;
  efMetadata?: EfMetadata;
}> {
  let scope3CO2e = 0;
  const metadata: any = { tier: input.tier };
  let efMeta: EfMetadata | undefined;

  if (input.tier === "TIER_1") {
    const energy = input.tier1EnergyConsumed || 0;
    const gridFactor = (efOverrides?.["MATERIAL"] ?? input.tier1GridFactor) || 0;
    const allocation = (input.tier1AllocationPct || 100) / 100;
    scope3CO2e = energy * gridFactor * allocation / 1000;
    metadata.energyConsumed = energy;
    metadata.gridFactor = gridFactor;
    metadata.allocationPct = input.tier1AllocationPct;
  }

  if (input.tier === "TIER_2") {
    const mass = input.tier2MassSold || 0;
    const factor = (efOverrides?.["MATERIAL"] ?? input.tier2IndustryFactor) || 0;
    scope3CO2e = mass * factor / 1000;
    metadata.massSold = mass;
    metadata.industryFactor = factor;
  }

  if (input.tier === "TIER_3") {
    const revenue = input.tier3Revenue || 0;
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: input.tier3Sector || "BUSINESS_SERVICES", region: "GLOBAL" });
    const factor = (efOverrides?.["MATERIAL"] ?? input.tier3EeioFactor) || eeioEmission?.value || 0;
    scope3CO2e = revenue * factor / 1000;
    metadata.revenue = revenue;
    metadata.eeioFactor = factor;

    if (eeioEmission && !input.tier3EeioFactor) {
      efMeta = buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: factor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      });
    }
  }

  return { scope3CO2e, metadata, efMetadata: efMeta };
}

export async function calculateCategory11(input: Cat11Input, efOverrides?: Record<string, number>): Promise<{
  scope3CO2e: number;
  metadata: any;
  efMetadata?: EfMetadata[];
}> {
  let scope3CO2e = 0;
  const metadata: any = { pathway: input.pathway };
  const efMetadataList: EfMetadata[] = [];

  if (input.pathway === "A") {
    const tier = input.pathwayATier || "TIER_2";
    metadata.pathwayATier = tier;

    if (tier === "TIER_1") {
      scope3CO2e = (input.meteredKwh || 0) * ((efOverrides?.["MATERIAL"] ?? input.gridFactor) || 0) / 1000;
      metadata.meteredKwh = input.meteredKwh;
    } else {
      const activeEnergy =
        (input.activeHoursPerDay || 0) * (input.activeKW || 0);
      const standbyEnergy =
        (input.standbyHoursPerDay || 0) * (input.standbyKW || 0);
      const dailyEnergy = activeEnergy + standbyEnergy;
      scope3CO2e =
        (input.unitsSold || 0) *
        dailyEnergy *
        (input.operatingDaysPerYear || 0) *
        (input.lifespanYears || 0) *
        ((efOverrides?.["MATERIAL"] ?? input.gridFactor) || 0) / 1000;
      metadata.dailyEnergyKWh = dailyEnergy;
      metadata.operatingDays = input.operatingDaysPerYear;
    }
    metadata.lifespanYears = input.lifespanYears;
  }

  if (input.pathway === "B") {
    const gwpFromOverride = efOverrides?.["REFRIGERANT_GWP"] ?? efOverrides?.["MATERIAL"];
    const gwpEmission = gwpFromOverride === undefined && !input.gwpFactor
      ? await efService.getFactor({ category: "REFRIGERANT_GWP", subcategory: input.gasType || "R-134a", region: "GLOBAL" })
      : null;
    const gwp = gwpFromOverride ?? (input.gwpFactor || gwpEmission?.value || 0);
    scope3CO2e =
      (input.unitsSold || 0) *
      (input.gasCapacityKg || 0) *
      (input.annualLeakRate || 0) *
      (input.lifespanYears || 0) *
      gwp / 1000;
    metadata.gasCapacityKg = input.gasCapacityKg;
    metadata.annualLeakRate = input.annualLeakRate;
    metadata.gwpFactor = gwp;
    metadata.lifespanYears = input.lifespanYears;

    if (gwpEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: gwpEmission.source, efDatasetVersion: gwpEmission.version,
        efYear: gwpEmission.metadata?.publishedYear ?? 2025,
        efCitation: gwpEmission.metadata?.citation ?? "",
        efValue: gwp, efUnit: gwpEmission.unit, efCategory: "REFRIGERANT_GWP",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  }

  if (input.pathway === "C") {
    const fuelSub = (input.fuelType || "DIESEL").toUpperCase().replace(/\s+/g, "_");
    const combFromOverride = efOverrides?.["FUEL_COMBUSTION"] ?? efOverrides?.["MATERIAL"];
    const combustionEmission = combFromOverride === undefined && !input.combustionFactor
      ? await efService.getFactor({ category: "FUEL_COMBUSTION", subcategory: fuelSub, region: "GLOBAL" })
      : null;
    const combFactor = combFromOverride ?? (input.combustionFactor || combustionEmission?.value || 0);
    scope3CO2e =
      (input.volumeSold || 0) * combFactor / 1000;
    metadata.volumeSold = input.volumeSold;
    metadata.combustionFactor = combFactor;

    if (combustionEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: combustionEmission.source, efDatasetVersion: combustionEmission.version,
        efYear: combustionEmission.metadata?.publishedYear ?? 2025,
        efCitation: combustionEmission.metadata?.citation ?? "",
        efValue: combFactor, efUnit: combustionEmission.unit, efCategory: "FUEL_COMBUSTION",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  }

  if (input.pathway === "D") {
    scope3CO2e =
      (input.unitsSold || 0) *
      (input.avgEnergyPerAction || 0) *
      (input.actionsOverLifespan || 0) *
      ((efOverrides?.["MATERIAL"] ?? input.gridFactor) || 0) / 1000;
    metadata.avgEnergyPerAction = input.avgEnergyPerAction;
    metadata.actionsOverLifespan = input.actionsOverLifespan;
  }

  return { scope3CO2e, metadata, efMetadata: efMetadataList.length > 0 ? efMetadataList : undefined };
}

const GLOBAL_DISPOSAL_SPLIT = {
  landfill: 0.8,
  incineration: 0.2,
  recycling: 0,
};

const DEFAULT_FREIGHT_FACTOR = 0.00062;

export async function calculateCategory12(input: Cat12Input, efOverrides?: Record<string, number>): Promise<{
  scope3CO2e: number;
  transportEmissions: number;
  disposalEmissions: number;
  metadata: any;
  efMetadata?: EfMetadata;
}> {
  const freightFromOverride = efOverrides?.["FREIGHT_FACTOR"] ?? efOverrides?.["MATERIAL"];
  const freightEmission = freightFromOverride === undefined && !input.freightTruckFactor
    ? await efService.getFactor({ category: "TRANSPORT_MODE", subcategory: "PURCHASED_GOODS_ROAD", region: "GLOBAL" })
    : null;
  const freightFactor = freightFromOverride ?? (input.freightTruckFactor || freightEmission?.value || DEFAULT_FREIGHT_FACTOR);
  const totalMass = input.productMassKg + input.packagingMassKg;
  const transportEmissions = totalMass * input.avgTransportKm * freightFactor / 1000;

  let disposalEmissions = 0;
  const metadata: any = { tier: input.tier, transportEmissions };
  let efMeta: EfMetadata | undefined;

  if (freightEmission && !input.freightTruckFactor) {
    efMeta = buildEfMetadata({
      efSource: freightEmission.source, efDatasetVersion: freightEmission.version,
      efYear: freightEmission.metadata?.publishedYear ?? 2025,
      efCitation: freightEmission.metadata?.citation ?? "",
      efValue: freightFactor, efUnit: freightEmission.unit, efCategory: "TRANSPORT_MODE",
      noDataAvailable: false, highUncertainty: false,
    });
  }

  if (input.tier === "TIER_1") {
    const recovered = input.unitsRecovered || 0;
    const factor = (efOverrides?.["MATERIAL"] ?? input.recyclingFacilityFactor) || 0;
    disposalEmissions = recovered * factor / 1000;
    metadata.unitsRecovered = recovered;
    metadata.recyclingFactor = factor;
  }

  if (input.tier === "TIER_2" || input.tier === "TIER_3") {
    const split =
      input.tier === "TIER_3"
        ? GLOBAL_DISPOSAL_SPLIT
        : input.regionalSplit || { landfill: 0.5, incineration: 0.3, recycling: 0.2 };

    const allBom = [
      ...(input.bomMaterials || []),
      ...(input.packagingBom || []),
    ];

    metadata.usedSplit = split;
    metadata.bomCount = allBom.length;

    const units = input.unitsSold || 0;

    for (const mat of allBom) {
      const massPerUnit = mat.massKg;
      const totalMassPerMaterial = units * massPerUnit;
      const landfillMass = totalMassPerMaterial * (split.landfill || 0);
      const incinerationMass = totalMassPerMaterial * (split.incineration || 0);
      const recyclingMass = totalMassPerMaterial * (split.recycling || 0);

      const landfillEmissions = landfillMass * mat.disposalFactor / 1000;
      const incinerationEmissions = incinerationMass * mat.disposalFactor / 1000;
      const recyclingEmissions = recyclingMass * 0;

      disposalEmissions +=
        landfillEmissions + incinerationEmissions + recyclingEmissions;
    }
  }

  const scope3CO2e = transportEmissions + disposalEmissions;

  return { scope3CO2e, transportEmissions, disposalEmissions, metadata, efMetadata: efMeta };
}

export const DOWNSTREAM_PROCESS_TYPES = [
  { code: "CNC_MACHINING", label: "Standard CNC Machining", factor: 0.5 },
  { code: "CHEMICAL_REFINING", label: "Chemical Refining", factor: 1.2 },
  { code: "INJECTION_MOLDING", label: "Injection Molding", factor: 0.8 },
  { code: "ASSEMBLY_PACKAGING", label: "Assembly & Packaging", factor: 0.3 },
  { code: "HEAT_TREATMENT", label: "Heat Treatment", factor: 1.5 },
  { code: "OTHER", label: "Other (custom factor)", factor: 0 },
];

export const DOWNSTREAM_INDUSTRY_SECTORS = [
  { code: "AUTOMOTIVE", label: "Automotive Manufacturing", factor: 0.0002 },
  { code: "TEXTILE_MILLS", label: "Textile Mills", factor: 0.0003 },
  { code: "ELECTRONICS", label: "Electronics Manufacturing", factor: 0.0001 },
  { code: "CHEMICAL_PROCESSING", label: "Chemical Processing", factor: 0.0005 },
  { code: "FOOD_BEVERAGE", label: "Food & Beverage", factor: 0.00015 },
  { code: "OTHER", label: "Other (custom factor)", factor: 0 },
];

export const FUEL_TYPES = [
  { code: "DIESEL", label: "Diesel", factor: 2.68, unit: "L" },
  { code: "PETROL", label: "Petrol / Gasoline", factor: 2.31, unit: "L" },
  { code: "NATURAL_GAS", label: "Natural Gas", factor: 2.02, unit: "m³" },
  { code: "COAL", label: "Coal", factor: 2.86, unit: "tonne" },
  { code: "LPG", label: "LPG", factor: 1.51, unit: "L" },
];

export async function calculateSoldProduct(params: {
  classification: ClassificationAnswers;
  cat10?: Cat10Input;
  cat11?: Cat11Input;
  cat12?: Cat12Input;
  efOverrides?: Record<string, number>;
}) {
  const result: {
    cat10Enabled: boolean;
    cat11Enabled: boolean;
    cat12Enabled: boolean;
    cat10?: { scope3CO2e: number; metadata: any };
    cat11?: { scope3CO2e: number; metadata: any };
    cat12?: { scope3CO2e: number; metadata: any };
    cat11Pathway?: string;
    totalScope3CO2e: number;
  } = {
    cat10Enabled: false,
    cat11Enabled: false,
    cat12Enabled: false,
    totalScope3CO2e: 0,
  };

  const c = params.classification;

  // Category 10: enabled if intermediate/component
  if (c.isIntermediate && params.cat10) {
    result.cat10Enabled = true;
    result.cat10 = await calculateCategory10(params.cat10, params.efOverrides);
    result.totalScope3CO2e += result.cat10.scope3CO2e;
  }

  // Category 11: depends on energy type
  if (c.energyType !== "NONE" || c.indirectEnergy) {
    if (params.cat11) {
      result.cat11Enabled = true;
      result.cat11Pathway = params.cat11.pathway;
      result.cat11 = await calculateCategory11(params.cat11, params.efOverrides);
      result.totalScope3CO2e += result.cat11.scope3CO2e;
    }
  }

  // Category 12: enabled if physical product
  if (c.isPhysicalProduct && params.cat12) {
    result.cat12Enabled = true;
    result.cat12 = await calculateCategory12(params.cat12, params.efOverrides);
    result.totalScope3CO2e += result.cat12.scope3CO2e;
  }

  return result;
}
