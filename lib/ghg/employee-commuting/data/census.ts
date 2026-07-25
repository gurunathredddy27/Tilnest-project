import type { CommuteMode } from "../types";

export type RegionalCensus = {
  modalSplit: Record<CommuteMode, number>;
  avgCommuteDistanceKm: number;
  avgWFHDaysPerYear: number;
  wfhHeatingSplit: { naturalGas: number; electricity: number; none: number };
  gridEF: number;
};

export const REGIONAL_CENSUS: Record<string, RegionalCensus> = {
  LONDON: {
    modalSplit: { CAR: 0.15, CARPOOL: 0.03, TRAIN: 0.45, BUS: 0.25, MOTORCYCLE: 0.02, BICYCLE: 0.05, WALK: 0.05, OTHER: 0 },
    avgCommuteDistanceKm: 12,
    avgWFHDaysPerYear: 60,
    wfhHeatingSplit: { naturalGas: 0.55, electricity: 0.30, none: 0.15 },
    gridEF: 0.180,
  },
  SOUTH_EAST: {
    modalSplit: { CAR: 0.55, CARPOOL: 0.10, TRAIN: 0.15, BUS: 0.10, MOTORCYCLE: 0.03, BICYCLE: 0.03, WALK: 0.04, OTHER: 0 },
    avgCommuteDistanceKm: 18,
    avgWFHDaysPerYear: 45,
    wfhHeatingSplit: { naturalGas: 0.65, electricity: 0.20, none: 0.15 },
    gridEF: 0.195,
  },
  MIDLANDS: {
    modalSplit: { CAR: 0.65, CARPOOL: 0.10, TRAIN: 0.08, BUS: 0.10, MOTORCYCLE: 0.02, BICYCLE: 0.02, WALK: 0.03, OTHER: 0 },
    avgCommuteDistanceKm: 16,
    avgWFHDaysPerYear: 35,
    wfhHeatingSplit: { naturalGas: 0.70, electricity: 0.15, none: 0.15 },
    gridEF: 0.215,
  },
  NORTHERN: {
    modalSplit: { CAR: 0.60, CARPOOL: 0.10, TRAIN: 0.08, BUS: 0.12, MOTORCYCLE: 0.02, BICYCLE: 0.03, WALK: 0.05, OTHER: 0 },
    avgCommuteDistanceKm: 14,
    avgWFHDaysPerYear: 30,
    wfhHeatingSplit: { naturalGas: 0.75, electricity: 0.10, none: 0.15 },
    gridEF: 0.200,
  },
  SCOTLAND: {
    modalSplit: { CAR: 0.58, CARPOOL: 0.10, TRAIN: 0.10, BUS: 0.12, MOTORCYCLE: 0.02, BICYCLE: 0.03, WALK: 0.05, OTHER: 0 },
    avgCommuteDistanceKm: 15,
    avgWFHDaysPerYear: 35,
    wfhHeatingSplit: { naturalGas: 0.60, electricity: 0.25, none: 0.15 },
    gridEF: 0.140,
  },
  DEFAULT: {
    modalSplit: { CAR: 0.50, CARPOOL: 0.10, TRAIN: 0.12, BUS: 0.15, MOTORCYCLE: 0.03, BICYCLE: 0.05, WALK: 0.05, OTHER: 0 },
    avgCommuteDistanceKm: 16,
    avgWFHDaysPerYear: 40,
    wfhHeatingSplit: { naturalGas: 0.60, electricity: 0.20, none: 0.20 },
    gridEF: 0.212,
  },
};

export function getRegionData(region: string): RegionalCensus {
  return REGIONAL_CENSUS[region] || REGIONAL_CENSUS.DEFAULT;
}
