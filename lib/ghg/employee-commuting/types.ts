export type CommuteMode =
  | "CAR" | "CARPOOL" | "TRAIN" | "BUS" | "MOTORCYCLE" | "BICYCLE" | "WALK" | "OTHER";

export type WFHHeatingSource = "ELECTRICITY" | "NATURAL_GAS" | "NONE";

export type CommutingTier = "TIER_1" | "TIER_2" | "TIER_3";
export type RoutingDestination = "SCOPE_3_CAT_7";

export type EmployeeSurveyEntry = {
  commutingDaysPerYear: number;
  transportMode: CommuteMode;
  oneWayDistanceKm: number;
  carpoolOccupants: number;
  wfhDaysPerYear: number;
  homePostcode: string;
  wfhHeatingSource: WFHHeatingSource;
};

export type Tier1Input = {
  totalCompanyHeadcount: number;
  isFullyRemote: boolean;
  employees: EmployeeSurveyEntry[];
};

export type Tier2Input = {
  totalCompanyHeadcount: number;
  isFullyRemote: boolean;
  facilityRegion: string;
  assumedWFHPercentage: number;
};

export type Tier3Input = {
  totalCompanyHeadcount: number;
  isFullyRemote: boolean;
  countryId: string;
};

export type CommutingInput = {
  tier: CommutingTier;
  monthsActive: number;
  tier1?: Tier1Input;
  tier2?: Tier2Input;
  tier3?: Tier3Input;
  efOverrides?: Record<string, number>;
};

export type EmployeeResult = {
  commuteEmissions: number;
  wfhEmissions: number;
  totalEmissions: number;
  wfhITCoolingEmissions: number;
  wfhHeatingEmissions: number;
  validated: boolean;
  metadata: any;
};

export type CommutingResult = {
  routingDestination: RoutingDestination;
  tier: CommutingTier;
  scope3CO2e: number;
  totalCommuteEmissions: number;
  totalWFHEmissions: number;
  totalCompanyHeadcount: number;
  isFullyRemote: boolean;
  monthsActive: number;
  prorationMultiplier: number;
  totalValidResponses: number;
  extrapolationFactor: number;
  responseRate: number;
  responseRateLow: boolean;
  employeeResults?: EmployeeResult[];
  region?: string;
  modalSplit?: Record<string, number>;
  regionalAvgDistanceKm?: number;
  nationalAverageEF?: number;
  highUncertainty?: boolean;
  metadata: any;
};
