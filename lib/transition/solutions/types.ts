import type { SolutionSource, SolutionClassification } from "@/scripts/solution-parsers/types";

export type { SolutionSource, SolutionClassification } from "@/scripts/solution-parsers/types";

export type SolutionCalculationInput = {
  source: SolutionSource;
  solutionName: string;
  adoptionUnits: number;
  region?: string;
  label?: string;
  financialYear?: string;
  company?: string;
  userEmail?: string;
  monthsActive?: number;
};

export type SolutionBreakdown = {
  solutionName: string;
  source: SolutionSource;
  sector: string;
  cluster: string;
  adoptionUnit: string;
  adoptionUnits: number;
  effectivenessTCO2ePerUnit: number | null;
  effectivenessUnit: string;
  annualReductionTCO2e: number;
  totalReductionTCO2e: number;
  costUsdPerTCO2e: number | null;
  classification: SolutionClassification;
};

export type SolutionCalculationResult = {
  solutions: SolutionBreakdown[];
  totalAnnualReductionTCO2e: number;
  totalReductionTCO2e: number;
  monthsActive: number;
  highUncertainty: boolean;
};

export type SolutionRecord = {
  _id?: string;
  company: string;
  userEmail: string;
  financialYear: string;
  label: string;
  source: SolutionSource;
  solutionName: string;
  sector: string;
  cluster: string;
  adoptionUnit: string;
  adoptionUnits: number;
  monthsActive: number;
  annualReductionTCO2e: number;
  totalReductionTCO2e: number;
  effectivenessTCO2ePerUnit: number | null;
  costUsdPerTCO2e: number | null;
  classification: SolutionClassification;
  highUncertainty: boolean;
  isDraft?: boolean;
  inputSnapshot?: any;
  createdAt?: Date;
  updatedAt?: Date;
};
