export type SolutionSource =
  | "PROJECT_DRAWDOWN"
  | "IEA"
  | "IRENA"
  | "SBTI"
  | "IPCC"
  | "CUSTOM";

export type SolutionMode = "CUT_EMISSIONS" | "REMOVE_CARBON" | "CUT_AND_REMOVE" | "OTHER" | "SOCIETY";

export type SolutionClassification = "HIGHLY_RECOMMENDED" | "WORTHWHILE" | "KEEP_WATCHING" | "NOT_RECOMMENDED" | "COMING_SOON";

export type SpeedOfAction = "EMERGENCY_BRAKE" | "GRADUAL" | "DELAYED";

export type ClimateSolution = {
  source: SolutionSource;
  solutionName: string;
  classification: SolutionClassification;
  mode: SolutionMode;
  action?: string;
  sector: string;
  cluster: string;
  adoptionUnit: string;
  effectivenessTCO2ePerUnit: number | null;
  effectivenessUnit: string;
  adoptionCurrent: string | null;
  adoptionAchievableRange: string | null;
  ghgImpactGtCO2eYr: string | null;
  costUsdPerTCO2e: number | null;
  climatePollutantsMitigated: string | null;
  speedOfAction: SpeedOfAction | null;
  climateAdaptationBenefits: string | null;
  environmentBenefits: string | null;
  humanWellbeingBenefits: string | null;
  region: string;
  metadata: {
    publishedYear?: number;
    url?: string;
    notes?: string;
    derived?: boolean;
    calculationMethodology?: string;
    sourceData?: string;
    gridEF?: string;
    fossilBenchmark?: string;
    [key: string]: unknown;
  };
};

export type ParserResult = {
  source: SolutionSource;
  version: string;
  solutionCount: number;
  solutions: ClimateSolution[];
  warnings: string[];
};

export type SolutionQueryParams = {
  source?: SolutionSource;
  sector?: string;
  cluster?: string;
  classification?: SolutionClassification;
  mode?: SolutionMode;
  search?: string;
  limit?: number;
  offset?: number;
};

export type SolutionQueryResponse = {
  solutions: ClimateSolution[];
  total: number;
  source: string;
};
