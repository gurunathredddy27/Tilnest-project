import type { TransitionAction } from "../types";

const SCOPE_MAP: Record<string, string> = {
  ENERGY: "scope2",
  TRAVEL: "scope3",
  WASTE: "scope3",
  PROCESS: "scope1",
  TRANSPORT: "scope3",
  OTHER: "scope1",
};

export function computeActionImpact(
  action: TransitionAction,
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number
): {
  netGhgAbatement: number;
} {
  const scope = SCOPE_MAP[action.type] || "scope1";
  const baseline =
    scope === "scope1"
      ? baselineScope1
      : scope === "scope2"
        ? baselineScope2
        : baselineScope3;

  const pctBased = baseline * (action.expectedEmissionReductionPct / 100);
  const netGhgAbatement = pctBased > 0 ? pctBased : (action.annualReductionTCO2e || 0);

  return { netGhgAbatement };
}
