import type { CommuteMode } from "./types";

export const STANDARD_WORKING_DAYS = 220;

export const IT_ENERGY_KWH_PER_DAY = 0.54;
export const COOLING_ENERGY_KWH_PER_DAY = 0.26;
export const HEATING_ENERGY_MJ_PER_DAY = 35;
export const NATURAL_GAS_EF = 0.184;
export const MJ_PER_KWH = 3.6;

export const DEFAULT_GRID_EF = 0.212;

export const WTW_EF: Record<CommuteMode, number> = {
  CAR: 0.171,
  CARPOOL: 0.171,
  TRAIN: 0.041,
  BUS: 0.089,
  MOTORCYCLE: 0.115,
  BICYCLE: 0,
  WALK: 0,
  OTHER: 0.100,
};
