import { calculateMobileCombustion } from "./mobileCombustionEngine";

type MobileVehicleBody = {
  fuelType?: string;
  activityType?: "fuel" | "distance" | "spend";
  tier?: "fuel" | "distance" | "spend";
  fuelVolume?: number | string;
  fuelUnit?: "litre" | "gallon";
  distance?: number | string;
  distanceUnit?: "km" | "mile";
  spend?: number | string;
  vehicleClass?: string;
  biogenicBlendPercentage?: number | string | null;
  efOverrides?: Record<string, number>;
};

function numberOrZero(value: number | string | undefined) {
  const numericValue = Number(value);

  return Number.isFinite(numericValue) ? numericValue : 0;
}

function optionalNumber(value: number | string | null | undefined) {
  if (value === "" || value === undefined || value === null) {
    return undefined;
  }

  const numericValue = Number(value);

  return Number.isFinite(numericValue) ? numericValue : undefined;
}

export async function calculateVehicleEmissionFields(body: MobileVehicleBody) {
  const activityType = body.activityType ?? body.tier ?? "fuel";

  const result = await calculateMobileCombustion({
    fuelType: body.fuelType ?? "Diesel",
    activityType,
    fuelVolume: numberOrZero(body.fuelVolume),
    fuelUnit: body.fuelUnit ?? "litre",
    distance: numberOrZero(body.distance),
    distanceUnit: body.distanceUnit ?? "km",
    spend: numberOrZero(body.spend),
    vehicleClass: body.vehicleClass,
    biogenicBlendPercentage: optionalNumber(body.biogenicBlendPercentage),
    efOverrides: body.efOverrides,
  });

  return {
    activityType,
    emissionsScope1: result.scope1 ?? 0,
    emissionsScope2: result.scope2 ?? 0,
    emissionsScope3_3: result.scope3_3 ?? 0,
    memoCO2: result.memoCO2,
    fossilVolume: result.fossilVolume,
    biogenicVolume: result.biogenicVolume,
    highUncertainty: result.highUncertainty ?? false,
  };
}
