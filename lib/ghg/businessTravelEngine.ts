import { efService } from "./ef-service";
import { buildEfMetadata, type EfMetadata } from "./ef-metadata";

export type Bucket = "AIR_TRAVEL" | "ROAD_RAIL" | "ACCOMMODATION" | "EVENT_SPACE";
export type Tier = "TIER_1" | "TIER_2" | "TIER_3";

export type CabinClass = "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
export type FuelType = "JET_A" | "SAF_BLEND";
export type RoadFuelType = "PETROL" | "DIESEL" | "ELECTRICITY";
export type EngineType = "ICE" | "HYBRID" | "EV";
export type HotelSegment = "ECONOMY" | "MIDSCALE" | "UPSCALE" | "LUXURY";

// ─── Shared ────────────────────────────────────────
export type SpendFields = {
  ticketCost?: number;
  currency?: string;
  taxIncluded?: boolean;
  expenseCategory?: string;
  spendYear?: number;
};

// ─── Air Travel ─────────────────────────────────────
export type FlightLeg = {
  originCode: string;
  destCode: string;
};

export type AirTravelInput = {
  tier: Tier;
  // Tier 1
  airline?: string;
  flightId?: string;
  fuelVolume?: number;
  fuelType?: FuelType;
  fossilPct?: number;
  fossilEF?: number;
  safPct?: number;
  safCh4N2OEF?: number;
  safBiogenicCO2EF?: number;
  hasSafEvidence?: boolean;
  safEvidenceUrl?: string;
  // Tier 2
  legs: FlightLeg[];
  cabinClass?: CabinClass;
  rfOverride?: number;
  // Tier 3
  spend?: SpendFields;
};

export type AirTravelResult = {
  scope3CO2e: number;
  biogenicCO2e: number;
  totalDistanceKm: number;
  haulClass: "SHORT" | "MEDIUM" | "LONG" | null;
  cabinClass?: CabinClass;
  tier: Tier;
  metadata: any;
  efMetadata?: EfMetadata[];
};

// ─── Road & Rail ────────────────────────────────────
export type RoadRailInput = {
  tier: Tier;
  vehicleType: string;
  // Tier 1
  fuelVolume?: number;
  kWh?: number;
  roadFuelType?: RoadFuelType;
  combustionEF?: number;
  wttEF?: number;
  // Tier 2
  distance?: number;
  engineType?: EngineType;
  isRideHail?: boolean;
  vehicleEF?: number;
  // Tier 3
  transportType?: string;
  spend?: SpendFields;
};

export type RoadRailResult = {
  scope3CO2e: number;
  assessedDistance: number;
  tier: Tier;
  metadata: any;
  efMetadata?: EfMetadata[];
};

// ─── Accommodation ──────────────────────────────────
export type AccommodationInput = {
  tier: Tier;
  // Tier 1
  hotelName?: string;
  nightsStayed?: number;
  propertySpecificEF?: number;
  // Tier 2 (CHSB)
  roomsOccupied?: number;
  nights?: number;
  country?: string;
  city?: string;
  starRating?: number;
  hotelSegment?: HotelSegment;
  // Tier 3
  spend?: SpendFields;
};

export type AccommodationResult = {
  scope3CO2e: number;
  chsbMatched: boolean;
  tier: Tier;
  metadata: any;
  efMetadata?: EfMetadata[];
};

// ─── Event & Meeting Spaces ─────────────────────────
export type EventSpaceInput = {
  tier: Tier;
  // Tier 1
  eventName?: string;
  venueName?: string;
  reportedCarbon?: number;
  reportedWater?: number;
  evidenceUrl?: string;
  // Tier 2 (CHSB)
  floorArea?: number;
  durationHours?: number;
  country?: string;
  city?: string;
  starRating?: number;
  // Tier 3
  spend?: SpendFields;
};

export type EventSpaceResult = {
  scope3CO2e: number;
  waterFootprint: number;
  waterDataUnavailable: boolean;
  chsbMatched: boolean;
  tier: Tier;
  metadata: any;
  efMetadata?: EfMetadata[];
};

// ─── Main Input / Result ────────────────────────────
export type BusinessTravelInput = {
  bucket: Bucket;
  label: string;
  financialYear: string;
  efOverrides?: Record<string, number>;
  airTravel?: AirTravelInput;
  roadRail?: RoadRailInput;
  accommodation?: AccommodationInput;
  eventSpace?: EventSpaceInput;
};

export type BusinessTravelResult = {
  bucket: Bucket;
  tier: Tier;
  totalScope3CO2e: number;
  airTravelResult?: AirTravelResult;
  roadRailResult?: RoadRailResult;
  accommodationResult?: AccommodationResult;
  eventSpaceResult?: EventSpaceResult;
};

// ════════════════════════════════════════════════════
//  CHSB 2026 LOOKUP TABLE
// ════════════════════════════════════════════════════

type ChsbRow = {
  country: string;
  city?: string;
  starRating?: number;
  segment?: HotelSegment;
  measure1: number; // kgCO₂e per room-night (Accommodation)
  measure7: number; // kgCO₂e per m²·hr (Event carbon)
  measure11: number; // litres per m²·hr (Event water)
};

const CHSB_2026: ChsbRow[] = [
  // US — exact city matches
  { country: "US", city: "New York", starRating: 5, measure1: 0.042, measure7: 0.0018, measure11: 1.2 },
  { country: "US", city: "New York", starRating: 4, measure1: 0.031, measure7: 0.0014, measure11: 0.9 },
  { country: "US", city: "New York", starRating: 3, measure1: 0.024, measure7: 0.0011, measure11: 0.7 },
  { country: "US", city: "San Francisco", starRating: 4, measure1: 0.028, measure7: 0.0013, measure11: 0.8 },
  { country: "US", city: "Chicago", starRating: 4, measure1: 0.029, measure7: 0.0013, measure11: 0.8 },
  { country: "US", city: "Los Angeles", starRating: 4, measure1: 0.027, measure7: 0.0012, measure11: 0.7 },
  // US — star rating medians (fallback when city missing)
  { country: "US", starRating: 5, measure1: 0.038, measure7: 0.0016, measure11: 1.0 },
  { country: "US", starRating: 4, measure1: 0.028, measure7: 0.0012, measure11: 0.8 },
  { country: "US", starRating: 3, measure1: 0.022, measure7: 0.0010, measure11: 0.6 },
  // US — all-hotels median (fallback when rating missing)
  { country: "US", measure1: 0.026, measure7: 0.0011, measure11: 0.7 },

  // UK
  { country: "GB", city: "London", starRating: 5, measure1: 0.038, measure7: 0.0016, measure11: 1.1 },
  { country: "GB", city: "London", starRating: 4, measure1: 0.029, measure7: 0.0013, measure11: 0.8 },
  { country: "GB", city: "Manchester", starRating: 4, measure1: 0.026, measure7: 0.0011, measure11: 0.7 },
  { country: "GB", starRating: 5, measure1: 0.035, measure7: 0.0015, measure11: 1.0 },
  { country: "GB", starRating: 4, measure1: 0.027, measure7: 0.0012, measure11: 0.7 },
  { country: "GB", starRating: 3, measure1: 0.020, measure7: 0.0009, measure11: 0.5 },
  { country: "GB", measure1: 0.024, measure7: 0.0010, measure11: 0.6 },

  // Germany
  { country: "DE", city: "Berlin", starRating: 4, measure1: 0.025, measure7: 0.0011, measure11: 0.7 },
  { country: "DE", city: "Frankfurt", starRating: 4, measure1: 0.026, measure7: 0.0011, measure11: 0.7 },
  { country: "DE", starRating: 4, measure1: 0.024, measure7: 0.0010, measure11: 0.6 },
  { country: "DE", starRating: 3, measure1: 0.019, measure7: 0.0008, measure11: 0.5 },
  { country: "DE", measure1: 0.022, measure7: 0.0009, measure11: 0.5 },

  // France
  { country: "FR", city: "Paris", starRating: 5, measure1: 0.036, measure7: 0.0015, measure11: 1.0 },
  { country: "FR", city: "Paris", starRating: 4, measure1: 0.027, measure7: 0.0012, measure11: 0.8 },
  { country: "FR", starRating: 4, measure1: 0.025, measure7: 0.0011, measure11: 0.7 },
  { country: "FR", measure1: 0.023, measure7: 0.0010, measure11: 0.6 },

  // Japan
  { country: "JP", city: "Tokyo", starRating: 4, measure1: 0.022, measure7: 0.0010, measure11: 0.6 },
  { country: "JP", starRating: 4, measure1: 0.020, measure7: 0.0009, measure11: 0.5 },
  { country: "JP", measure1: 0.019, measure7: 0.0008, measure11: 0.5 },

  // India
  { country: "IN", city: "Mumbai", starRating: 5, measure1: 0.030, measure7: 0.0013, measure11: 0.8 },
  { country: "IN", city: "Mumbai", starRating: 4, measure1: 0.022, measure7: 0.0010, measure11: 0.6 },
  { country: "IN", city: "Delhi", starRating: 4, measure1: 0.021, measure7: 0.0009, measure11: 0.6 },
  { country: "IN", starRating: 4, measure1: 0.020, measure7: 0.0009, measure11: 0.5 },
  { country: "IN", measure1: 0.018, measure7: 0.0008, measure11: 0.5 },

  // UAE
  { country: "AE", city: "Dubai", starRating: 5, measure1: 0.045, measure7: 0.0020, measure11: 1.4 },
  { country: "AE", city: "Dubai", starRating: 4, measure1: 0.034, measure7: 0.0015, measure11: 1.0 },
  { country: "AE", starRating: 5, measure1: 0.042, measure7: 0.0018, measure11: 1.3 },
  { country: "AE", measure1: 0.030, measure7: 0.0013, measure11: 0.9 },

  // Singapore
  { country: "SG", starRating: 4, measure1: 0.024, measure7: 0.0011, measure11: 0.7 },
  { country: "SG", measure1: 0.022, measure7: 0.0010, measure11: 0.6 },

  // Global fallback (no country match)
  { country: "GLOBAL", measure1: 0.024, measure7: 0.0012, measure11: 0.8 },
];

// ════════════════════════════════════════════════════
//  CABIN CLASS EMISSION FACTORS (kg CO₂e / km)
// ════════════════════════════════════════════════════

const CABIN_CLASS_EF: Record<CabinClass, { short: number; medium: number; long: number }> = {
  ECONOMY: { short: 0.158, medium: 0.115, long: 0.092 },
  PREMIUM_ECONOMY: { short: 0.205, medium: 0.150, long: 0.120 },
  BUSINESS: { short: 0.395, medium: 0.288, long: 0.230 },
  FIRST: { short: 0.553, medium: 0.403, long: 0.322 },
};

// ════════════════════════════════════════════════════
//  ROAD VEHICLE EMISSION FACTORS (kg CO₂e / km)
// ════════════════════════════════════════════════════

const VEHICLE_EF: Record<string, number> = {
  PASSENGER_CAR: 0.18,
  TAXI: 0.18,
  RIDE_HAIL: 0.18,
  RENTAL_CAR: 0.18,
  BUS: 0.82,
  RAIL: 0.035,
  NATIONAL_RAIL: 0.041,
  SUBWAY: 0.028,
  MOTORCYCLE: 0.14,
  OTHER: 0.18,
};

// ════════════════════════════════════════════════════
//  EEIO FACTORS (tCO₂e / $)
// ════════════════════════════════════════════════════

const EEIO_FACTORS: Record<string, number> = {
  AIR_TRAVEL: 0.00045,
  ROAD_RAIL: 0.00035,
  ACCOMMODATION: 0.00028,
  EVENT_SPACE: 0.00038,
};

// Approximate inflation multipliers to deflate to EEIO base year (2022)
const INFLATION_INDICES: Record<string, number> = {
  "2026": 0.85, "2025": 0.88, "2024": 0.92, "2023": 0.96,
  "2022": 1.00, "2021": 1.04, "2020": 1.07,
};

// ════════════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════════════

const AIRPORT_COORDS: Record<string, { lat: number; lng: number }> = {
  JFK: { lat: 40.6413, lng: -73.7781 }, LHR: { lat: 51.47, lng: -0.4543 },
  DXB: { lat: 25.2528, lng: 55.3644 }, SIN: { lat: 1.3644, lng: 103.9915 },
  HKG: { lat: 22.308, lng: 113.9185 }, NRT: { lat: 35.7647, lng: 140.3864 },
  CDG: { lat: 49.0097, lng: 2.5479 }, FRA: { lat: 50.0379, lng: 8.5622 },
  AMS: { lat: 52.3105, lng: 4.7683 }, SFO: { lat: 37.6213, lng: -122.379 },
  LAX: { lat: 33.9416, lng: -118.4085 }, ORD: { lat: 41.9742, lng: -87.9073 },
  ATL: { lat: 33.6407, lng: -84.4277 }, DEL: { lat: 28.5562, lng: 77.1 },
  BOM: { lat: 19.0896, lng: 72.8656 }, SYD: { lat: -33.9399, lng: 151.1753 },
  MEX: { lat: 19.4363, lng: -99.0721 }, GRU: { lat: -23.4356, lng: -46.4731 },
  PEK: { lat: 40.0799, lng: 116.6031 }, IST: { lat: 41.2608, lng: 28.742 },
  DOH: { lat: 25.2731, lng: 51.608 }, CAI: { lat: 30.1219, lng: 31.4056 },
  MUC: { lat: 48.3538, lng: 11.7861 }, ZRH: { lat: 47.4582, lng: 8.555 },
  MAD: { lat: 40.4983, lng: -3.5676 }, BCN: { lat: 41.303, lng: 2.075 },
  FCO: { lat: 41.8003, lng: 12.2389 }, CPH: { lat: 55.618, lng: 12.6508 },
  ARN: { lat: 59.6519, lng: 17.9186 }, HEL: { lat: 60.3172, lng: 24.9633 },
  OSL: { lat: 60.1939, lng: 11.1004 }, KUL: { lat: 2.7456, lng: 101.7072 },
  BKK: { lat: 13.6811, lng: 100.7471 }, ICN: { lat: 37.4602, lng: 126.4407 },
  TPE: { lat: 25.0777, lng: 121.2328 },
};

function deg2rad(deg: number): number { return deg * (Math.PI / 180); }

function greatCircleDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getHaulClass(adjustedKm: number): "SHORT" | "MEDIUM" | "LONG" {
  if (adjustedKm <= 785) return "SHORT";
  if (adjustedKm <= 3700) return "MEDIUM";
  return "LONG";
}

function getAirportCoords(code: string): { lat: number; lng: number } | null {
  return AIRPORT_COORDS[code.toUpperCase()] || null;
}

function extractTaxes(spend: SpendFields | undefined): { baseFare: number; spendYear: number } {
  if (!spend || !spend.ticketCost) return { baseFare: 0, spendYear: 2026 };
  const gross = spend.ticketCost;
  const baseFare = spend.taxIncluded ? gross / 1.1 : gross;
  const spendYear = spend.spendYear || 2026;
  return { baseFare, spendYear };
}

function deflateToEeioBaseYear(amount: number, spendYear: number): number {
  const multiplier = INFLATION_INDICES[String(spendYear)] || 0.85;
  return amount * multiplier;
}

function chsbLookup(country?: string, city?: string, starRating?: number): { measure1: number; measure7: number; measure11: number; matched: boolean; fallbackReason: string } {
  let fallbackReason = "Exact match";
  let row: ChsbRow | undefined;

  // Try exact city + star rating
  if (country && city && starRating !== undefined) {
    row = CHSB_2026.find((r) => r.country === country && r.city?.toLowerCase() === city.toLowerCase() && r.starRating === starRating);
  }

  // Fallback: city exists but star rating missing
  if (!row && country && city) {
    row = CHSB_2026.find((r) => r.country === country && r.city?.toLowerCase() === city.toLowerCase() && r.starRating === undefined);
    if (row) fallbackReason = "Star rating missing, used city median";
  }

  // Fallback: country + star rating
  if (!row && country && starRating !== undefined) {
    row = CHSB_2026.find((r) => r.country === country && r.city === undefined && r.starRating === starRating);
    if (row) fallbackReason = "City missing, used country average for this star rating";
  }

  // Fallback: country all-hotels
  if (!row && country) {
    row = CHSB_2026.find((r) => r.country === country && r.city === undefined && r.starRating === undefined);
    if (row) fallbackReason = "City and star rating missing, used country all-hotels median";
  }

  // Global fallback
  if (!row) {
    row = CHSB_2026.find((r) => r.country === "GLOBAL");
    fallbackReason = "Country not in CHSB, used global default";
  }

  return {
    measure1: row?.measure1 ?? 0.024,
    measure7: row?.measure7 ?? 0.0012,
    measure11: row?.measure11 ?? 0.8,
    matched: !!row && row.country !== "GLOBAL",
    fallbackReason,
  };
}

const DEFAULT_SAF_CH4_N2O_EF = 0.015;
const DEFAULT_SAF_BIOGENIC_CO2_EF = 0.052;
const DEFAULT_FOSSIL_EF = 3.15;

// ════════════════════════════════════════════════════
//  AIR TRAVEL ENGINE
// ════════════════════════════════════════════════════

export async function calculateAirTravel(input: AirTravelInput, efOverrides?: Record<string, number>): Promise<AirTravelResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let biogenicCO2e = 0;
  let totalDistanceKm = 0;
  let haulClass: "SHORT" | "MEDIUM" | "LONG" | null = null;
  const metadata: any = { tier, airline: input.airline, flightId: input.flightId };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    const volume = input.fuelVolume || 0;
    const fossilPct = input.fossilPct ?? 1;
    const safPct = input.safPct ?? 0;
    const fossilEF = input.fossilEF || DEFAULT_FOSSIL_EF;
    const safCh4N2O = input.safCh4N2OEF || DEFAULT_SAF_CH4_N2O_EF;
    const safBioCO2 = input.safBiogenicCO2EF || DEFAULT_SAF_BIOGENIC_CO2_EF;

    const fossilVolume = volume * fossilPct;
    const safVolume = volume * safPct;

    scope3CO2e = fossilVolume * fossilEF + safVolume * safCh4N2O;
    biogenicCO2e = safVolume * safBioCO2;

    metadata.fuelVolume = volume;
    metadata.fuelType = input.fuelType;
    metadata.fossilPct = fossilPct;
    metadata.safPct = safPct;
    metadata.hasSafEvidence = input.hasSafEvidence;
    metadata.safEvidenceUrl = input.safEvidenceUrl;
  }

  if (tier === "TIER_2") {
    const legs = input.legs || [];
    const cabinClass = input.cabinClass || "ECONOMY";
    const rfOverride = input.rfOverride;
    let totalRawKm = 0;

    for (const leg of legs) {
      const origin = getAirportCoords(leg.originCode);
      const dest = getAirportCoords(leg.destCode);
      if (origin && dest) {
        totalRawKm += greatCircleDistanceKm(origin.lat, origin.lng, dest.lat, dest.lng);
      }
    }

    totalDistanceKm = totalRawKm * 1.09;
    haulClass = getHaulClass(totalDistanceKm);

    const cabinSubcategory = `${cabinClass}_${haulClass!.toUpperCase()}`;
    const cabinEfOverride = efOverrides?.["CABIN_CLASS"];
    let baseEF: number;
    let cabinEfEmission: Awaited<ReturnType<typeof efService.getFactor>> | undefined;

    if (cabinEfOverride !== undefined) {
      baseEF = cabinEfOverride;
    } else {
      cabinEfEmission = await efService.getFactor({
        category: "CABIN_CLASS",
        subcategory: cabinSubcategory,
        region: "GLOBAL",
      });
      const cabinEFs = CABIN_CLASS_EF[cabinClass];
      baseEF = cabinEfEmission?.value ?? cabinEFs[haulClass.toLowerCase() as "short" | "medium" | "long"];
    }

    if (cabinEfEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: cabinEfEmission.source, efDatasetVersion: cabinEfEmission.version,
        efYear: cabinEfEmission.metadata?.publishedYear ?? 2025,
        efCitation: cabinEfEmission.metadata?.citation ?? "",
        efValue: baseEF, efUnit: cabinEfEmission.unit, efCategory: "CABIN_CLASS",
        noDataAvailable: false, highUncertainty: false,
      }));
    }

    const rfMultiplier = rfOverride ?? 1.9;
    const wttFactor = 1.15;

    scope3CO2e = totalDistanceKm * baseEF * rfMultiplier * wttFactor;
    metadata.totalRawKm = totalRawKm;
    metadata.adjustedKm = totalDistanceKm;
    metadata.haulClass = haulClass;
    metadata.cabinClass = cabinClass;
    metadata.rfMultiplier = rfMultiplier;
    metadata.rfOverridden = rfOverride !== undefined;
    metadata.wttFactor = wttFactor;
    metadata.legCount = legs.length;
  }

  if (tier === "TIER_3") {
    const { baseFare, spendYear } = extractTaxes(input.spend);
    const deflatedFare = deflateToEeioBaseYear(baseFare, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "AIR_TRAVEL", region: "GLOBAL" });
    const eeioFactor = eeioEmission?.value ?? EEIO_FACTORS.AIR_TRAVEL;
    scope3CO2e = deflatedFare * eeioFactor;
    metadata.baseFare = baseFare;
    metadata.deflatedFare = deflatedFare;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return { scope3CO2e, biogenicCO2e, totalDistanceKm, haulClass, cabinClass: input.cabinClass, tier, metadata, efMetadata: efMetadataList };
}

// ════════════════════════════════════════════════════
//  ROAD & RAIL ENGINE
// ════════════════════════════════════════════════════

export async function calculateRoadRail(input: RoadRailInput): Promise<RoadRailResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let assessedDistance = 0;
  const metadata: any = { tier, vehicleType: input.vehicleType };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    const volume = input.fuelVolume || 0;
    const kWh = input.kWh || 0;
    const combEF = input.combustionEF || 2.5;
    const wttEF = input.wttEF || 0.4;
    const elecEF = 0.15;
    const elecWtt = 0.05;

    const fuelEmissions = volume * (combEF + wttEF);
    const elecEmissions = kWh * (elecEF + elecWtt);
    scope3CO2e = fuelEmissions + elecEmissions;

    metadata.fuelVolume = volume;
    metadata.kWh = kWh;
    metadata.roadFuelType = input.roadFuelType;
    metadata.combustionEF = combEF;
    metadata.wttEF = wttEF;
  }

  if (tier === "TIER_2") {
    const rawDistance = input.distance || 0;
    const isRideHail = input.isRideHail || false;
    assessedDistance = isRideHail ? rawDistance * 1.45 : rawDistance;
    const vehicleSubcategory = input.vehicleType?.toUpperCase().replace(/\s+/g, "_") || "PASSENGER_CAR";
    const vehicleEfEmission = await efService.getFactor({ category: "VEHICLE_DISTANCE", subcategory: vehicleSubcategory, region: "GLOBAL" });
    const ef = input.vehicleEF || vehicleEfEmission?.value || VEHICLE_EF[input.vehicleType] || 0.18;
    scope3CO2e = assessedDistance * ef;
    metadata.rawDistance = rawDistance;
    metadata.assessedDistance = assessedDistance;
    metadata.isRideHail = isRideHail;
    metadata.deadheadMultiplier = isRideHail ? 1.45 : 1;
    metadata.engineType = input.engineType;
    metadata.vehicleEF = ef;

    if (vehicleEfEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: vehicleEfEmission.source, efDatasetVersion: vehicleEfEmission.version,
        efYear: vehicleEfEmission.metadata?.publishedYear ?? 2025,
        efCitation: vehicleEfEmission.metadata?.citation ?? "",
        efValue: ef, efUnit: vehicleEfEmission.unit, efCategory: "VEHICLE_DISTANCE",
        noDataAvailable: false, highUncertainty: false,
      }));
    }
  }

  if (tier === "TIER_3") {
    const { baseFare, spendYear } = extractTaxes(input.spend);
    const deflatedFare = deflateToEeioBaseYear(baseFare, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "ROAD_RAIL_TRAVEL", region: "GLOBAL" });
    const eeioFactor = eeioEmission?.value ?? EEIO_FACTORS.ROAD_RAIL;
    scope3CO2e = deflatedFare * eeioFactor;
    metadata.baseFare = baseFare;
    metadata.deflatedFare = deflatedFare;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.transportType = input.transportType;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return { scope3CO2e, assessedDistance, tier, metadata, efMetadata: efMetadataList };
}

// ════════════════════════════════════════════════════
//  ACCOMMODATION ENGINE
// ════════════════════════════════════════════════════

export async function calculateAccommodation(input: AccommodationInput): Promise<AccommodationResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let chsbMatched = false;
  const metadata: any = { tier, hotelName: input.hotelName };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    const nights = input.nightsStayed || 0;
    const ef = input.propertySpecificEF || 0;
    scope3CO2e = nights * ef;
    metadata.nightsStayed = nights;
    metadata.propertySpecificEF = ef;
  }

  if (tier === "TIER_2") {
    const rooms = input.roomsOccupied || 1;
    const nights = input.nights || 0;
    const lookup = chsbLookup(input.country, input.city, input.starRating);
    chsbMatched = lookup.matched;
    scope3CO2e = rooms * nights * lookup.measure1;
    metadata.roomsOccupied = rooms;
    metadata.nights = nights;
    metadata.country = input.country;
    metadata.city = input.city;
    metadata.starRating = input.starRating;
    metadata.hotelSegment = input.hotelSegment;
    metadata.chsbEF = lookup.measure1;
    metadata.chsbMatched = chsbMatched;
    metadata.fallbackReason = lookup.fallbackReason;
  }

  if (tier === "TIER_3") {
    const { baseFare, spendYear } = extractTaxes(input.spend);
    const deflatedFare = deflateToEeioBaseYear(baseFare, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "ACCOMMODATION", region: "GLOBAL" });
    const eeioFactor = eeioEmission?.value ?? EEIO_FACTORS.ACCOMMODATION;
    scope3CO2e = deflatedFare * eeioFactor;
    metadata.baseFare = baseFare;
    metadata.deflatedFare = deflatedFare;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return { scope3CO2e, chsbMatched, tier, metadata, efMetadata: efMetadataList };
}

// ════════════════════════════════════════════════════
//  EVENT & MEETING SPACES ENGINE
// ════════════════════════════════════════════════════

export async function calculateEventSpace(input: EventSpaceInput): Promise<EventSpaceResult> {
  const tier = input.tier;
  let scope3CO2e = 0;
  let waterFootprint = 0;
  let waterDataUnavailable = false;
  let chsbMatched = false;
  const metadata: any = { tier, eventName: input.eventName, venueName: input.venueName };
  const efMetadataList: EfMetadata[] = [];

  if (tier === "TIER_1") {
    scope3CO2e = input.reportedCarbon || 0;
    waterFootprint = input.reportedWater || 0;
    metadata.reportedCarbon = input.reportedCarbon;
    metadata.reportedWater = input.reportedWater;
    metadata.evidenceUrl = input.evidenceUrl;
  }

  if (tier === "TIER_2") {
    const area = input.floorArea || 0;
    const hours = input.durationHours || 0;
    const lookup = chsbLookup(input.country, input.city, input.starRating);
    chsbMatched = lookup.matched;

    scope3CO2e = area * hours * lookup.measure7;
    waterFootprint = area * hours * lookup.measure11;
    metadata.floorArea = area;
    metadata.durationHours = hours;
    metadata.country = input.country;
    metadata.city = input.city;
    metadata.starRating = input.starRating;
    metadata.chsbMeasure7 = lookup.measure7;
    metadata.chsbMeasure11 = lookup.measure11;
    metadata.chsbMatched = chsbMatched;
    metadata.fallbackReason = lookup.fallbackReason;
  }

  if (tier === "TIER_3") {
    const { baseFare, spendYear } = extractTaxes(input.spend);
    const deflatedFare = deflateToEeioBaseYear(baseFare, spendYear);
    const eeioEmission = await efService.getFactor({ category: "EEIO", subcategory: "EVENT_SPACE", region: "GLOBAL" });
    const eeioFactor = eeioEmission?.value ?? EEIO_FACTORS.EVENT_SPACE;
    scope3CO2e = deflatedFare * eeioFactor;
    waterFootprint = 0;
    waterDataUnavailable = true;
    metadata.baseFare = baseFare;
    metadata.deflatedFare = deflatedFare;
    metadata.eeioFactor = eeioFactor;
    metadata.spendYear = spendYear;
    metadata.waterDataUnavailable = true;
    metadata.highUncertainty = true;

    if (eeioEmission) {
      efMetadataList.push(buildEfMetadata({
        efSource: eeioEmission.source, efDatasetVersion: eeioEmission.version,
        efYear: eeioEmission.metadata?.publishedYear ?? 2025,
        efCitation: eeioEmission.metadata?.citation ?? "",
        efValue: eeioFactor, efUnit: eeioEmission.unit, efCategory: "EEIO",
        noDataAvailable: false, highUncertainty: true,
      }));
    }
  }

  return { scope3CO2e, waterFootprint, waterDataUnavailable, chsbMatched, tier, metadata, efMetadata: efMetadataList };
}

// ════════════════════════════════════════════════════
//  MAIN ORCHESTRATOR
// ════════════════════════════════════════════════════

export async function calculateBusinessTravel(input: BusinessTravelInput): Promise<BusinessTravelResult> {
  const bucket = input.bucket;
  let totalScope3CO2e = 0;
  let tier: Tier = "TIER_1";
  let airTravelResult: AirTravelResult | undefined;
  let roadRailResult: RoadRailResult | undefined;
  let accommodationResult: AccommodationResult | undefined;
  let eventSpaceResult: EventSpaceResult | undefined;

  if (bucket === "AIR_TRAVEL" && input.airTravel) {
    airTravelResult = await calculateAirTravel(input.airTravel, input.efOverrides);
    tier = airTravelResult.tier;
    totalScope3CO2e += airTravelResult.scope3CO2e;
  }

  if (bucket === "ROAD_RAIL" && input.roadRail) {
    roadRailResult = await calculateRoadRail(input.roadRail);
    tier = roadRailResult.tier;
    totalScope3CO2e += roadRailResult.scope3CO2e;
  }

  if (bucket === "ACCOMMODATION" && input.accommodation) {
    accommodationResult = await calculateAccommodation(input.accommodation);
    tier = accommodationResult.tier;
    totalScope3CO2e += accommodationResult.scope3CO2e;
  }

  if (bucket === "EVENT_SPACE" && input.eventSpace) {
    eventSpaceResult = await calculateEventSpace(input.eventSpace);
    tier = eventSpaceResult.tier;
    totalScope3CO2e += eventSpaceResult.scope3CO2e;
  }

  return { bucket, tier, totalScope3CO2e, airTravelResult, roadRailResult, accommodationResult, eventSpaceResult };
}
