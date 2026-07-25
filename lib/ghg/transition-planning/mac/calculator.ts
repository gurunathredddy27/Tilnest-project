import type { TransitionAction } from "../types";
import type { MACPoint, MACDataset } from "./types";
import { MAC_THRESHOLDS } from "./constants";

function categorizeMAC(mac: number): MACPoint["category"] {
  if (mac < 0) return "PROFITABLE";
  if (mac <= MAC_THRESHOLDS.LOW_COST_MAX) return "LOW_COST";
  return "HIGH_COST";
}

function annualizeCapEx(capitalInvestment: number, usefulLife: number): number {
  if (!isFinite(usefulLife) || usefulLife <= 0) return capitalInvestment;
  return capitalInvestment / usefulLife;
}

export function computeMACPoint(
  action: TransitionAction & { _id?: string },
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number,
  baselineYear: number
): MACPoint | null {
  if (!action.isActive) return null;
  if (action.netGhgAbatement <= 0) return null;

  const usefulLife = Math.max(action.targetYear - baselineYear, 1);
  const annualizedCapEx = annualizeCapEx(action.capitalInvestment, usefulLife);
  const annualOperatingSavings = action.netSavings;
  const mac = (annualizedCapEx - annualOperatingSavings) / action.netGhgAbatement;

  return {
    actionId: action._id?.toString() || "",
    name: action.name,
    type: action.type,
    targetYear: action.targetYear,
    totalAbatement: action.netGhgAbatement,
    cumulativeAbatement: 0,
    mac,
    capEx: action.capitalInvestment,
    category: categorizeMAC(mac),
    annualizedCapEx,
    annualOperatingSavings,
  };
}

export function computeMACDataset(
  actions: (TransitionAction & { _id?: string })[],
  baselineScope1: number,
  baselineScope2: number,
  baselineScope3: number,
  baselineYear: number
): MACDataset {
  const points: MACPoint[] = [];

  for (const action of actions) {
    const point = computeMACPoint(action, baselineScope1, baselineScope2, baselineScope3, baselineYear);
    if (point) points.push(point);
  }

  points.sort((a, b) => a.mac - b.mac);

  let cumAbatement = 0;
  for (const p of points) {
    cumAbatement += p.totalAbatement;
    p.cumulativeAbatement = cumAbatement;
  }

  let profitableCount = 0;
  let lowCostCount = 0;
  let highCostCount = 0;
  let totalAbatement = 0;
  let weightedMACSum = 0;
  let maxCapEx = 0;

  for (const p of points) {
    if (p.category === "PROFITABLE") profitableCount++;
    else if (p.category === "LOW_COST") lowCostCount++;
    else highCostCount++;

    totalAbatement += p.totalAbatement;
    weightedMACSum += p.mac * p.totalAbatement;
    if (p.capEx > maxCapEx) maxCapEx = p.capEx;
  }

  return {
    points,
    profitableCount,
    lowCostCount,
    highCostCount,
    totalAbatement,
    weightedAverageMAC: totalAbatement > 0 ? weightedMACSum / totalAbatement : 0,
    maxCapEx,
  };
}
