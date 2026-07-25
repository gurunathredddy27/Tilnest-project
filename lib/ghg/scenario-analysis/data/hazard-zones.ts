import type { HazardType } from "../types";

export type HazardZone = {
  id: string;
  hazardType: HazardType;
  label: string;
  color: string;
  fillOpacity: number;
  coordinates: [number, number][][];
};

const AUS_COASTAL: [number, number][] = [
  [-33.6, 151.0], [-33.7, 151.4], [-33.9, 151.3], [-34.0, 151.0],
  [-33.9, 150.8], [-33.7, 150.7], [-33.5, 150.8],
];

const AUS_RIVERINE: [number, number][] = [
  [-34.0, 142.0], [-34.5, 143.5], [-35.0, 144.0], [-35.5, 144.5],
  [-35.0, 145.0], [-34.0, 145.5], [-33.5, 144.0], [-33.0, 143.0],
];

const AUS_URBAN: [number, number][] = [
  [-33.7, 150.8], [-33.9, 151.3], [-34.0, 151.0], [-33.8, 150.6],
];

const AUS_BUSHFIRE: [number, number][] = [
  [-33.0, 148.0], [-33.5, 150.0], [-34.0, 150.5], [-35.0, 150.0],
  [-35.5, 149.0], [-36.0, 148.0], [-35.5, 147.0], [-34.5, 147.5],
];

const AUS_HEAT: [number, number][] = [
  [-23.0, 130.0], [-23.0, 140.0], [-28.0, 140.0], [-30.0, 138.0],
  [-30.0, 130.0], [-26.0, 128.0],
];

const AUS_SEA_LEVEL: [number, number][] = [
  [-33.6, 151.0], [-33.7, 151.4], [-33.9, 151.3], [-34.0, 151.0],
  [-33.9, 150.8], [-33.7, 150.7], [-33.5, 150.8],
];

const AUS_DROUGHT: [number, number][] = [
  [-30.0, 135.0], [-30.0, 145.0], [-35.0, 145.0], [-36.0, 143.0],
  [-35.0, 140.0], [-34.0, 135.0],
];

export const HAZARD_ZONES: HazardZone[] = [
  {
    id: "zone_coastal_flood",
    hazardType: "COASTAL_FLOODING",
    label: "Coastal Flooding Zone",
    color: "#2563EB",
    fillOpacity: 0.15,
    coordinates: [AUS_COASTAL],
  },
  {
    id: "zone_riverine_flood",
    hazardType: "RIVERINE_FLOODING",
    label: "Riverine Flooding Zone",
    color: "#0EA5E9",
    fillOpacity: 0.15,
    coordinates: [AUS_RIVERINE],
  },
  {
    id: "zone_urban_flood",
    hazardType: "URBAN_FLOOD",
    label: "Urban Flood Zone",
    color: "#06B6D4",
    fillOpacity: 0.15,
    coordinates: [AUS_URBAN],
  },
  {
    id: "zone_bushfire",
    hazardType: "BUSHFIRE",
    label: "Bushfire Risk Zone",
    color: "#DC2626",
    fillOpacity: 0.12,
    coordinates: [AUS_BUSHFIRE],
  },
  {
    id: "zone_extreme_heat",
    hazardType: "EXTREME_HEAT",
    label: "Extreme Heat Zone",
    color: "#EA580C",
    fillOpacity: 0.12,
    coordinates: [AUS_HEAT],
  },
  {
    id: "zone_sea_level_rise",
    hazardType: "SEA_LEVEL_RISE",
    label: "Sea Level Rise Zone",
    color: "#7C3AED",
    fillOpacity: 0.12,
    coordinates: [AUS_SEA_LEVEL],
  },
  {
    id: "zone_drought",
    hazardType: "DROUGHT",
    label: "Drought Zone",
    color: "#D97706",
    fillOpacity: 0.12,
    coordinates: [AUS_DROUGHT],
  },
];

export function pointInPolygon(lat: number, lng: number, polygon: [number, number][]): boolean {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i][1], yi = polygon[i][0];
    const xj = polygon[j][1], yj = polygon[j][0];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function detectHazardsForAsset(lat: number, lng: number): HazardType[] {
  const result: HazardType[] = [];
  for (const zone of HAZARD_ZONES) {
    for (const ring of zone.coordinates) {
      if (pointInPolygon(lat, lng, ring)) {
        result.push(zone.hazardType);
        break;
      }
    }
  }
  return result;
}

export function detectHazardsForAssets(
  assets: { latitude: number; longitude: number }[]
): Record<number, HazardType[]> {
  const result: Record<number, HazardType[]> = {};
  assets.forEach((asset, idx) => {
    result[idx] = detectHazardsForAsset(asset.latitude, asset.longitude);
  });
  return result;
}
