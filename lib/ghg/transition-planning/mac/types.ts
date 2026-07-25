export type MACCategory = "PROFITABLE" | "LOW_COST" | "HIGH_COST";

export type MACPoint = {
  actionId: string;
  name: string;
  type: string;
  targetYear: number;
  totalAbatement: number;
  cumulativeAbatement: number;
  mac: number;
  capEx: number;
  category: MACCategory;
  annualizedCapEx: number;
  annualOperatingSavings: number;
};

export type MACDataset = {
  points: MACPoint[];
  profitableCount: number;
  lowCostCount: number;
  highCostCount: number;
  totalAbatement: number;
  weightedAverageMAC: number;
  maxCapEx: number;
};
