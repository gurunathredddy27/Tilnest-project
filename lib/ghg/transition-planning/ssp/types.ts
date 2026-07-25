export type SSPScenarioId = "SSP1-2.6" | "SSP2-4.5" | "SSP3-7.0" | "SSP5-8.5";

export type SSPWarmingClass = "<2°C" | "2-3°C" | "3-4°C" | ">4°C";

export type SSPFactorCategory =
  | "Utilities Electricity Grid"
  | "Fuel Natural Gas"
  | "Air Travel"
  | "Refrigerants"
  | "Company Vehicle"
  | "Waste"
  | "Purchased Goods & Services"
  | "Business Travel"
  | "Commuting"
  | "Upstream Transportation";

export type SSPFactorMethod = {
  category: SSPFactorCategory;
  method: string;
};

export type SSPScenarioDef = {
  id: SSPScenarioId;
  warmingClass: SSPWarmingClass;
  label: string;
  description: string;
  businessImplication: string;
  color: string;
  annualReductionPct: number;
  factors: SSPFactorMethod[];
};

export type SSPYearPoint = {
  year: number;
  scope1: number;
  scope2: number;
  scope3: number;
  total: number;
};

export type SSPScenarioSummary = {
  finalProjectedEmissions: number;
  totalChangePct: number;
  externalTrendContribution: number;
  actionContribution: number;
  totalImpact: number;
  externalTrendPct: number;
  actionPct: number;
  totalImpactPct: number;
};

export type SSPScenarioResult = {
  scenarioId: SSPScenarioId;
  label: string;
  warmingClass: SSPWarmingClass;
  color: string;
  description: string;
  businessImplication: string;
  trajectory: SSPYearPoint[];
  cumulativeReductionPct: number;
  summary: SSPScenarioSummary;
};

export type SSPDataset = {
  baseline: { year: number; total: number; scope1: number; scope2: number; scope3: number };
  scenarios: SSPScenarioResult[];
  sbtiPathway: { year: number; requiredTotal: number }[];
};
