import { VEHICLE_DISTANCE_FACTORS as VEHICLE_DISTANCE_FACTORS_FALLBACK } from "./mobileVehicleDistanceFactors";
import {
  GWP_CH4 as GWP_CH4_FALLBACK,
  GWP_N2O as GWP_N2O_FALLBACK,
  FUEL_PRICE_PER_LITRE as FUEL_PRICE_FALLBACK,
  ENGINE_FUEL_RATE as ENGINE_FUEL_RATE_FALLBACK,
  GRID_EF as GRID_EF_FALLBACK,
  GRID_WTT_FACTOR as GRID_WTT_FALLBACK,
  FOSSIL_WTT_FACTOR as FOSSIL_WTT_FALLBACK,
  BIOGENIC_WTT_FACTOR as BIOGENIC_WTT_FALLBACK,
  VEHICLE_DISTANCE_WTT_FACTORS as VEHICLE_DISTANCE_WTT_FALLBACK,
} from "./mobileCombustionConstants";
import { efService } from "./ef-service";
import { buildEfMetadata, type EfMetadata } from "./ef-metadata";

type EquipmentInput = {
  fuelType: string;

  engineKW?: number;

  activityType?: "hours" | "distance" | "fuel" | "spend";

  hours?: number;

  distance?: number;

  distanceUnit?: "km" | "mile";

  fuelVolume?: number;

  fuelUnit?: "litre" | "gallon";

  spend?: number;

  loadFactor?: number;

  biogenicBlendPercentage?: number;

  vehicleClass?: string;

  efOverrides?: Record<string, number>;
};

const KM_PER_MILE = 1.60934;
const LITRES_PER_GALLON = 3.78541;

function normalizeDistance(value = 0, unit: "km" | "mile" = "km") {
  return unit === "mile" ? value * KM_PER_MILE : value;
}

function normalizeFuel(value = 0, unit: "litre" | "gallon" = "litre") {
  return unit === "gallon" ? value * LITRES_PER_GALLON : value;
}

const FACTORS = {
  Diesel: { co2: 2.68, ch4: 0, n2o: 0, wtt: 0.2, bioPercent: 0 },
  Petrol: { co2: 2.31, ch4: 0, n2o: 0, wtt: 0.18, bioPercent: 0 },

  "B20 Biodiesel": { co2: 2.68, ch4: 0.0001, n2o: 0.00005, wtt: 0.15, bioPercent: 20 },
  "E10 Petrol": { co2: 2.31, ch4: 0.0001, n2o: 0.00005, wtt: 0.14, bioPercent: 10 },

  "100% Wood Pellets": { co2: 0, ch4: 0.0001, n2o: 0.00005, wtt: 0.05, bioPercent: 100 },
  "Landfill Biogas": { co2: 0, ch4: 0.0001, n2o: 0.00005, wtt: 0.04, bioPercent: 100 },

  "Custom Biodiesel Blend": { co2: 2.68, ch4: 0.0001, n2o: 0.00005, wtt: 0.15, bioPercent: 0 },

  Electricity: { co2: 0, ch4: 0, n2o: 0, wtt: 0, bioPercent: 0 },
} as const;

function getEVkWh(distanceKm: number) {
  return distanceKm * 0.2;
}

function getFuelSubcategory(fuelType: string): string {
  const map: Record<string, string> = {
    Diesel: "DIESEL",
    Petrol: "PETROL",
    "B20 Biodiesel": "DIESEL",
    "E10 Petrol": "PETROL",
    "100% Wood Pellets": "WOOD",
    "Landfill Biogas": "NATURAL_GAS",
    "Custom Biodiesel Blend": "DIESEL",
    Electricity: "ELECTRICITY",
  };
  return map[fuelType] || "DIESEL";
}

function getVehicleSubcategory(vehicleClass: string): string {
  const map: Record<string, string> = {
    Car: "CAR",
    SUV: "SUV",
    Van: "VAN",
    Truck: "TRUCK",
    "Light Truck": "LIGHT_TRUCK",
    "Heavy Truck": "HEAVY_TRUCK",
    Bus: "BUS",
  };
  return map[vehicleClass] || "CAR";
}

export type MobileCombustionEfMetadata = {
  gwpCh4?: EfMetadata;
  gwpN2o?: EfMetadata;
  gridEf?: EfMetadata;
  fuelCombustion?: EfMetadata;
  fuelWtt?: EfMetadata;
  vehicleDistance?: EfMetadata;
};

export async function calculateMobileCombustion(input: EquipmentInput) {
  let totalVolume = 0;
  const efOverrides = input.efOverrides;

  const factor =
    FACTORS[input.fuelType as keyof typeof FACTORS] ?? FACTORS.Diesel;

  // ── Fetch emission factors from EF service ──────────────
  const fuelSub = getFuelSubcategory(input.fuelType);
  const isDistance = input.activityType === "distance";
  const vSub = isDistance ? getVehicleSubcategory(input.vehicleClass || "Car") : "";

  const [
    gwpCh4Emission,
    gwpN2oEmission,
    gridEfEmission,
    fuelCombustionEmission,
    fuelWttEmission,
    vehicleDistanceEmission,
  ] = await Promise.all([
    efService.getFactor({ category: "GWP", subcategory: "CH4_AR5", region: "GLOBAL", gas: "CH4" }),
    efService.getFactor({ category: "GWP", subcategory: "N2O_AR5", region: "GLOBAL", gas: "N2O" }),
    efService.getFactor({ category: "GRID_EF", subcategory: "MOBILE_GRID_EF", region: "GLOBAL" }),
    input.fuelType !== "Electricity"
      ? efService.getFactor({ category: "FUEL_COMBUSTION", subcategory: fuelSub, region: "GLOBAL" })
      : Promise.resolve(undefined),
    input.fuelType !== "Electricity"
      ? efService.getFactor({ category: "FUEL_WTT", subcategory: fuelSub, region: "GLOBAL" })
      : Promise.resolve(undefined),
    isDistance
      ? efService.getFactor({ category: "VEHICLE_DISTANCE", subcategory: vSub, region: "GLOBAL" })
      : Promise.resolve(undefined),
  ]);

  // ── Resolve EF values: efOverrides > efService > hardcoded ──
  const GWP_CH4 = efOverrides?.["GWP:CH4_AR5"] ?? gwpCh4Emission?.value ?? GWP_CH4_FALLBACK;
  const GWP_N2O = efOverrides?.["GWP:N2O_AR5"] ?? gwpN2oEmission?.value ?? GWP_N2O_FALLBACK;
  const gridEfValue = efOverrides?.["GRID_EF:MOBILE_GRID_EF"] ?? gridEfEmission?.value ?? GRID_EF_FALLBACK;

  // Fuel combustion CO₂: efOverrides > efService > hardcoded FACTORS.co2
  const fuelCo2 = efOverrides?.[`FUEL_COMBUSTION:${fuelSub}`]
    ?? fuelCombustionEmission?.value
    ?? factor.co2;

  // Fuel WTT: efOverrides > efService > hardcoded factor.wtt (fossil) or BIOGENIC (bio)
  const fuelWttFossil = efOverrides?.[`FUEL_WTT:${fuelSub}`]
    ?? fuelWttEmission?.value
    ?? factor.wtt;

  // ── Build EF metadata ──
  const efMetadata: MobileCombustionEfMetadata = {
    gwpCh4: buildEfMetadata({
      efSource: gwpCh4Emission?.source ?? "CUSTOM",
      efDatasetVersion: gwpCh4Emission?.version ?? "",
      efYear: gwpCh4Emission?.metadata?.publishedYear ?? 2025,
      efCitation: gwpCh4Emission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: GWP_CH4, efUnit: "dimensionless", efCategory: "GWP",
      noDataAvailable: false, highUncertainty: false,
    }),
    gwpN2o: buildEfMetadata({
      efSource: gwpN2oEmission?.source ?? "CUSTOM",
      efDatasetVersion: gwpN2oEmission?.version ?? "",
      efYear: gwpN2oEmission?.metadata?.publishedYear ?? 2025,
      efCitation: gwpN2oEmission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: GWP_N2O, efUnit: "dimensionless", efCategory: "GWP",
      noDataAvailable: false, highUncertainty: false,
    }),
    gridEf: gridEfEmission ? buildEfMetadata({
      efSource: gridEfEmission.source, efDatasetVersion: gridEfEmission.version,
      efYear: gridEfEmission.metadata?.publishedYear ?? 2025,
      efCitation: gridEfEmission.metadata?.citation ?? "",
      efValue: gridEfValue, efUnit: gridEfEmission.unit, efCategory: "GRID_EF",
      noDataAvailable: false, highUncertainty: false,
    }) : undefined,
    fuelCombustion: buildEfMetadata({
      efSource: fuelCombustionEmission?.source ?? "CUSTOM",
      efDatasetVersion: fuelCombustionEmission?.version ?? "",
      efYear: fuelCombustionEmission?.metadata?.publishedYear ?? 2025,
      efCitation: fuelCombustionEmission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: fuelCo2, efUnit: "kgCO2e/L", efCategory: "FUEL_COMBUSTION",
      noDataAvailable: false, highUncertainty: false,
    }),
    fuelWtt: buildEfMetadata({
      efSource: fuelWttEmission?.source ?? "CUSTOM",
      efDatasetVersion: fuelWttEmission?.version ?? "",
      efYear: fuelWttEmission?.metadata?.publishedYear ?? 2025,
      efCitation: fuelWttEmission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: fuelWttFossil, efUnit: "kgCO2e/L", efCategory: "FUEL_WTT",
      noDataAvailable: false, highUncertainty: false,
    }),
    vehicleDistance: isDistance ? buildEfMetadata({
      efSource: vehicleDistanceEmission?.source ?? "CUSTOM",
      efDatasetVersion: vehicleDistanceEmission?.version ?? "",
      efYear: vehicleDistanceEmission?.metadata?.publishedYear ?? 2025,
      efCitation: vehicleDistanceEmission?.metadata?.citation ?? "Hardcoded fallback",
      efValue: vehicleDistanceEmission?.value ?? VEHICLE_DISTANCE_FACTORS_FALLBACK[input.vehicleClass || "Car"] ?? VEHICLE_DISTANCE_FACTORS_FALLBACK.Car,
      efUnit: vehicleDistanceEmission?.unit ?? "tCO2e/km", efCategory: "VEHICLE_DISTANCE",
      noDataAvailable: false, highUncertainty: false,
    }) : undefined,
  };

  // -----------------------------
  // EV INTERCEPTOR (SCOPE 2)
  // -----------------------------
  if (input.fuelType === "Electricity") {
    const distance = normalizeDistance(input.distance, input.distanceUnit);

    const kWh = getEVkWh(distance);
    const scope2KgCO2e = kWh * gridEfValue;
    const scope3_3 = scope2KgCO2e * GRID_WTT_FALLBACK;

    return {
      scope1: 0,
      scope2: scope2KgCO2e,
      scope3_3,
      memoCO2: 0,
      fossilVolume: 0,
      biogenicVolume: 0,
      highUncertainty: false,
      efMetadata,
    };
  }

  // -----------------------------
  // TIER 1
  // -----------------------------
  if (input.activityType === "fuel") {
    totalVolume = normalizeFuel(input.fuelVolume, input.fuelUnit);
  }

  // -----------------------------
  // TIER 2 HOURS
  // -----------------------------
  if (input.activityType === "hours") {
    totalVolume =
      (input.hours || 0) *
      (input.engineKW || 0) *
      (input.loadFactor || 1) *
      ENGINE_FUEL_RATE_FALLBACK;
  }

  // -----------------------------
  // TIER 2 DISTANCE (FIXED: NO FUEL CONVERSION)
  // -----------------------------
  if (input.activityType === "distance") {
    const distance = normalizeDistance(input.distance, input.distanceUnit);

    const ef =
      efOverrides?.[`VEHICLE_DISTANCE:${vSub}`]
      ?? vehicleDistanceEmission?.value
      ?? VEHICLE_DISTANCE_FACTORS_FALLBACK[input.vehicleClass || "Car"]
      ?? VEHICLE_DISTANCE_FACTORS_FALLBACK.Car;

    const wttEmission = await efService.getFactor({
      category: "VEHICLE_DISTANCE",
      subcategory: `WTT_${vSub}`,
      region: "GLOBAL",
    });
    const wttEf =
      efOverrides?.[`VEHICLE_DISTANCE:WTT_${vSub}`]
      ?? wttEmission?.value
      ?? VEHICLE_DISTANCE_WTT_FALLBACK[input.vehicleClass || "Car"]
      ?? VEHICLE_DISTANCE_WTT_FALLBACK.Car;

    return {
      scope1: distance * ef,
      scope2: 0,
      scope3_3: distance * wttEf,
      memoCO2: 0,
      fossilVolume: 0,
      biogenicVolume: 0,
      highUncertainty: false,
      efMetadata,
    };
  }

  // -----------------------------
  // TIER 3 SPEND
  // -----------------------------
  if (input.activityType === "spend") {
    totalVolume = (input.spend || 0) / FUEL_PRICE_FALLBACK;
  }

  // -----------------------------
  // BIOGENIC SPLIT (FIXED PRIORITY OVERRIDE)
  // -----------------------------
  const blend =
    input.biogenicBlendPercentage ??
    factor.bioPercent;

  const bioPct = blend / 100;

  const biogenicVolume = totalVolume * bioPct;
  const fossilVolume = totalVolume * (1 - bioPct);

  // -----------------------------
  // PATH 1 — Fossil direct emissions (uses efService/override CO₂ factor)
  // -----------------------------
  const fossilScope1 = fossilVolume * fuelCo2;

  // -----------------------------
  // PATH 2 — Biogenic CH₄/N₂O
  // -----------------------------
  const biogenicScope1 =
    biogenicVolume * factor.ch4 * GWP_CH4 +
    biogenicVolume * factor.n2o * GWP_N2O;

  // -----------------------------
  // PATH 3 — Biogenic CO₂ memo
  // -----------------------------
  const memoCO2 = biogenicVolume * factor.co2;

  // -----------------------------
  // WTT — uses efService/override WTT factor (fossil), constant (biogenic)
  // -----------------------------
  const scope3_3 =
    fossilVolume * fuelWttFossil +
    biogenicVolume * BIOGENIC_WTT_FALLBACK;

  return {
    scope1: fossilScope1 + biogenicScope1,
    scope2: 0,
    scope3_3,
    memoCO2,
    fossilVolume,
    biogenicVolume,
    highUncertainty: input.activityType === "spend",
    efMetadata,
  };
}
