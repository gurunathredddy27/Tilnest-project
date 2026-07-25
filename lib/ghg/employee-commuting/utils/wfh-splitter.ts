import type { WFHHeatingSource } from "../types";
import {
  IT_ENERGY_KWH_PER_DAY,
  COOLING_ENERGY_KWH_PER_DAY,
  HEATING_ENERGY_MJ_PER_DAY,
  NATURAL_GAS_EF,
  MJ_PER_KWH,
} from "../constants";

export type WFHEmissionResult = {
  itCooling: number;
  heating: number;
  total: number;
};

export function calcWFH(
  wfhDays: number,
  heatingSource: WFHHeatingSource,
  gridEF: number,
  efOverrides?: Record<string, number>,
): WFHEmissionResult {
  const itKwh = efOverrides?.["WFH_IT_KWH"] ?? IT_ENERGY_KWH_PER_DAY;
  const coolingKwh = efOverrides?.["WFH_COOLING_KWH"] ?? COOLING_ENERGY_KWH_PER_DAY;
  const heatingMj = efOverrides?.["WFH_HEATING_MJ"] ?? HEATING_ENERGY_MJ_PER_DAY;
  const gasEf = efOverrides?.["WFH_NATURAL_GAS_EF"] ?? NATURAL_GAS_EF;

  const itCooling = wfhDays * (itKwh + coolingKwh) * gridEF;

  let heating = 0;
  if (heatingSource === "NATURAL_GAS") {
    heating = wfhDays * heatingMj * gasEf;
  } else if (heatingSource === "ELECTRICITY") {
    heating = wfhDays * (heatingMj / MJ_PER_KWH) * gridEF;
  }

  return { itCooling, heating, total: itCooling + heating };
}

export function calcRegionalWFH(census: {
  avgWFHDaysPerYear: number;
  wfhHeatingSplit: { naturalGas: number; electricity: number; none: number };
  gridEF: number;
}, hasWFH: boolean, efOverrides?: Record<string, number>): number {
  if (!hasWFH) return 0;
  const wfhDays = census.avgWFHDaysPerYear;
  const split = census.wfhHeatingSplit;
  const gridEF = efOverrides?.["GRID_EF_KG_KWH"] ?? census.gridEF;

  const itKwh = efOverrides?.["WFH_IT_KWH"] ?? IT_ENERGY_KWH_PER_DAY;
  const coolingKwh = efOverrides?.["WFH_COOLING_KWH"] ?? COOLING_ENERGY_KWH_PER_DAY;
  const heatingMj = efOverrides?.["WFH_HEATING_MJ"] ?? HEATING_ENERGY_MJ_PER_DAY;
  const gasEf = efOverrides?.["WFH_NATURAL_GAS_EF"] ?? NATURAL_GAS_EF;

  const gasPortion = split.naturalGas || 0;
  const elecPortion = split.electricity || 0;

  const itCoolingTotal = wfhDays * (itKwh + coolingKwh) * gridEF;

  const gasHeating = gasPortion > 0
    ? wfhDays * heatingMj * gasEf * gasPortion
    : 0;
  const elecHeating = elecPortion > 0
    ? wfhDays * (heatingMj / MJ_PER_KWH) * gridEF * elecPortion
    : 0;

  return itCoolingTotal + gasHeating + elecHeating;
}
