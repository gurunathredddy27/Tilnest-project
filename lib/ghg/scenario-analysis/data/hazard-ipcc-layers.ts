import type { PhysicalPeril } from "../calculators/physical-risk-types";
import type { NGFSScenarioId } from "../types";

export type IPCCPerilMultiplier = {
  scenarioId: NGFSScenarioId;
  horizonYear: number;
  peril: PhysicalPeril;
  intensityMultiplier: number; // e.g. 1.25 = +25% intensity/frequency vs baseline
};

export const IPCC_AR6_PERIL_MULTIPLIERS: Record<
  NGFSScenarioId,
  Record<number, Record<PhysicalPeril, number>>
> = {
  NGFS_NET_ZERO_2050: {
    2030: {
      FLOOD: 1.10,
      BUSHFIRE: 1.15,
      CYCLONE: 1.05,
      HEATWAVE: 1.20,
      COASTAL_INUNDATION: 1.10,
    },
    2040: {
      FLOOD: 1.18,
      BUSHFIRE: 1.25,
      CYCLONE: 1.10,
      HEATWAVE: 1.35,
      COASTAL_INUNDATION: 1.20,
    },
    2050: {
      FLOOD: 1.25,
      BUSHFIRE: 1.30,
      CYCLONE: 1.15,
      HEATWAVE: 1.45,
      COASTAL_INUNDATION: 1.30,
    },
  },
  NGFS_DELAYED_TRANSITION: {
    2030: {
      FLOOD: 1.15,
      BUSHFIRE: 1.22,
      CYCLONE: 1.08,
      HEATWAVE: 1.28,
      COASTAL_INUNDATION: 1.15,
    },
    2040: {
      FLOOD: 1.30,
      BUSHFIRE: 1.40,
      CYCLONE: 1.20,
      HEATWAVE: 1.55,
      COASTAL_INUNDATION: 1.35,
    },
    2050: {
      FLOOD: 1.45,
      BUSHFIRE: 1.55,
      CYCLONE: 1.30,
      HEATWAVE: 1.75,
      COASTAL_INUNDATION: 1.50,
    },
  },
  NGFS_CURRENT_POLICIES: {
    2030: {
      FLOOD: 1.20,
      BUSHFIRE: 1.30,
      CYCLONE: 1.12,
      HEATWAVE: 1.35,
      COASTAL_INUNDATION: 1.20,
    },
    2040: {
      FLOOD: 1.50,
      BUSHFIRE: 1.65,
      CYCLONE: 1.35,
      HEATWAVE: 1.90,
      COASTAL_INUNDATION: 1.55,
    },
    2050: {
      FLOOD: 1.85,
      BUSHFIRE: 2.10,
      CYCLONE: 1.60,
      HEATWAVE: 2.50,
      COASTAL_INUNDATION: 2.00,
    },
  },
  NGFS_BELOW_2C: {
    2030: {
      FLOOD: 1.08,
      BUSHFIRE: 1.12,
      CYCLONE: 1.03,
      HEATWAVE: 1.15,
      COASTAL_INUNDATION: 1.08,
    },
    2040: {
      FLOOD: 1.15,
      BUSHFIRE: 1.20,
      CYCLONE: 1.08,
      HEATWAVE: 1.28,
      COASTAL_INUNDATION: 1.15,
    },
    2050: {
      FLOOD: 1.20,
      BUSHFIRE: 1.25,
      CYCLONE: 1.12,
      HEATWAVE: 1.35,
      COASTAL_INUNDATION: 1.22,
    },
  },
  NGFS_NDCS: {
    2030: {
      FLOOD: 1.18,
      BUSHFIRE: 1.28,
      CYCLONE: 1.10,
      HEATWAVE: 1.32,
      COASTAL_INUNDATION: 1.18,
    },
    2040: {
      FLOOD: 1.40,
      BUSHFIRE: 1.50,
      CYCLONE: 1.25,
      HEATWAVE: 1.70,
      COASTAL_INUNDATION: 1.42,
    },
    2050: {
      FLOOD: 1.65,
      BUSHFIRE: 1.80,
      CYCLONE: 1.45,
      HEATWAVE: 2.15,
      COASTAL_INUNDATION: 1.75,
    },
  },
};

export function getIPCCPerilMultiplier(
  scenarioId: NGFSScenarioId,
  horizonYear: number,
  peril: PhysicalPeril
): number {
  const scenarioMap = IPCC_AR6_PERIL_MULTIPLIERS[scenarioId] || IPCC_AR6_PERIL_MULTIPLIERS["NGFS_NET_ZERO_2050"];
  // Fallback to nearest year if exact year missing
  const yearKey = horizonYear <= 2030 ? 2030 : horizonYear <= 2040 ? 2040 : 2050;
  const yearMap = scenarioMap[yearKey] || scenarioMap[2050];
  return yearMap[peril] || 1.0;
}
