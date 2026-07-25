import client from "@/lib/mongodb";
import { ACS_DATA_COLLECTION, ACS_REGIONAL_FALLBACKS, DEFAULT_REGION_FALLBACK } from "./data/acs-data";
import type { ACSHazardDoc } from "./data/acs-data";
import type { PhysicalPeril } from "./calculators/physical-risk-types";

function getRegionFromLatLng(lat: number, lng: number): string {
  if (lat < -40) return "TAS";
  if (lat < -35) return "VIC";
  if (lat < -30) return "NSW";
  if (lat < -25) return "QLD";
  if (lat < -20) return "NT";
  return "WA";
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findClosestSA2Match(
  acsDocs: ACSHazardDoc[],
  lat: number,
  lng: number,
  peril: PhysicalPeril,
  maxDistanceKm: number = 50
): ACSHazardDoc | undefined {
  const candidates = acsDocs.filter(
    (d) =>
      d.peril === peril &&
      d.latitude !== undefined &&
      d.longitude !== undefined &&
      d.sa2Code
  );

  if (candidates.length === 0) return undefined;

  let closest: ACSHazardDoc | undefined;
  let closestDistance = Infinity;

  for (const c of candidates) {
    const dist = haversineDistanceKm(lat, lng, c.latitude!, c.longitude!);
    if (dist < closestDistance && dist <= maxDistanceKm) {
      closestDistance = dist;
      closest = c;
    }
  }

  return closest;
}

export function getBaseProbability(
  assetLat: number | undefined,
  assetLng: number | undefined,
  locationKey: string,
  acsDocs: ACSHazardDoc[],
  peril: PhysicalPeril
): { baseProbability: number; interruptionDays: number; regionalMult: number } {
  const regionalFallback = ACS_REGIONAL_FALLBACKS[locationKey] || DEFAULT_REGION_FALLBACK;

  // Tier 1: SA2-level match from ACS docs (gridded data)
  if (assetLat !== undefined && assetLng !== undefined) {
    const sa2Match = findClosestSA2Match(acsDocs, assetLat, assetLng, peril);
    if (sa2Match) {
      return {
        baseProbability: sa2Match.baseProbability,
        interruptionDays: sa2Match.expectedDaysInterruption,
        regionalMult: regionalFallback[peril].regionalMultiplier,
      };
    }
  }

  // Tier 2: Regional match from ACS docs
  const regionMatch = acsDocs.find(
    (d) => d.peril === peril && d.region === locationKey && !d.sa2Code
  );
  if (regionMatch) {
    return {
      baseProbability: regionMatch.baseProbability,
      interruptionDays: regionMatch.expectedDaysInterruption,
      regionalMult: regionalFallback[peril].regionalMultiplier,
    };
  }

  // Tier 3: In-memory fallback
  return {
    baseProbability: regionalFallback[peril].baseProbability,
    interruptionDays: regionalFallback[peril].interruptionDays,
    regionalMult: regionalFallback[peril].regionalMultiplier,
  };
}

export async function fetchACSDocs(
  scenarioId: string,
  horizonYear: number
): Promise<ACSHazardDoc[]> {
  try {
    const db = (await client.connect()).db("tilnest");
    const docs = await db
      .collection(ACS_DATA_COLLECTION)
      .find({ scenario: scenarioId, year: horizonYear })
      .toArray();
    return docs as unknown as ACSHazardDoc[];
  } catch {
    return [];
  }
}
