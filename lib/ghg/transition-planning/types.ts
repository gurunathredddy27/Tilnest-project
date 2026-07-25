export type ProjectionYear = 2030 | 2040 | 2050;

export type ActionType = "ENERGY" | "TRAVEL" | "WASTE" | "PROCESS" | "TRANSPORT" | "OTHER";

export type ActionStatus = "PLANNED" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export type TransitionAction = {
  _id?: string;
  company: string;
  userEmail: string;
  financialYear: string;
  name: string;
  type: ActionType;
  status: ActionStatus;
  location: string;
  assignedOwner: string;
  targetYear: ProjectionYear;
  description: string;
  capitalInvestment: number;
  expectedEnergySavingsKwh: number;
  currentUtilityRate: number;
  expectedEmissionReductionPct: number;
  netSavings: number;
  paybackPeriod: number | null;
  netGhgAbatement: number;
  marginalAbatementCost: number;
  isActive: boolean;
  highUncertainty: boolean;
  /** Optional — populated when action is created from a Scenario Analysis opportunity */
  opportunityId?: string;
  /** Optional — populated when action is sourced from the Solutions Library */
  solutionSource?: string;
  solutionName?: string;
  solutionSector?: string;
  solutionCluster?: string;
  solutionAdoptionUnit?: string;
  solutionEffectivenessTCO2ePerUnit?: number | null;
  solutionClassification?: string;
  adoptionUnits?: number;
  annualReductionTCO2e?: number;
  createdAt: Date;
  updatedAt: Date;
};

export type TransitionAssessment = {
  _id?: string;
  company: string;
  userEmail: string;
  financialYear: string;
  label: string;
  baselineYear: number;
  baselineScope1: number;
  baselineScope2: number;
  baselineScope3: number;
  annualGrowthRate: number;
  targetYears: ProjectionYear[];
  externalTrendReductionPct: number;
  actions: TransitionAction[];
  createdAt: Date;
  updatedAt: Date;
};

export type BAUPoint = {
  year: number;
  scope1: number;
  scope2: number;
  scope3: number;
  total: number;
};

export type SBTiPoint = {
  year: number;
  requiredTotal: number;
};

export type HistoricalPoint = {
  year: number;
  scope1: number;
  scope2: number;
  scope3: number;
};

import type { ExternalTrendType } from "./external-trends/types";
import type { MACDataset } from "./mac/types";
import type { SSPDataset } from "./ssp/types";

export type ProjectionDataset = {
  years: number[];
  historical: HistoricalPoint[];
  bau: BAUPoint[];
  sbtiPathway: SBTiPoint[];
  withActions: { year: number; total: number }[];
  externalTrends: { year: number; reduction: number }[];
  externalTrendsByType: { year: number; byType: Record<ExternalTrendType, number> }[];
};

export type ProjectionResult = {
  projection: ProjectionDataset;
  macCurve: MACDataset;
  warmingScenarios: SSPDataset;
  totalAbatement: number;
  totalSavings: number;
  averagePayback: number;
};
