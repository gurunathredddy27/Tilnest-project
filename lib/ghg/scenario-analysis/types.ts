export type NGFSScenarioId =
  | "NGFS_CURRENT_POLICIES"
  | "NGFS_NDCS"
  | "NGFS_NET_ZERO_2050"
  | "NGFS_DELAYED_TRANSITION"
  | "NGFS_BELOW_2C";

export type AssetCategory = "DIRECT_OPERATIONS" | "UPSTREAM" | "DOWNSTREAM";

export type HazardType =
  | "COASTAL_FLOODING"
  | "RIVERINE_FLOODING"
  | "URBAN_FLOOD"
  | "BUSHFIRE"
  | "EXTREME_HEAT"
  | "SEA_LEVEL_RISE"
  | "DROUGHT";

export type ResilienceLevel = "NONE" | "LOW" | "MEDIUM" | "HIGH";

export type HazardOverlayMode = "auto" | "manual";

export type TimeHorizon = {
  label: string;
  minYears: number;
  maxYears: number;
};

export type ResilienceParams = {
  floodDefenses: ResilienceLevel;
  coolingCapacity: ResilienceLevel;
  structuralRating: ResilienceLevel;
  emergencyProtocol: ResilienceLevel;
};

export type ScenarioConfig = {
  _id?: string;
  company: string;
  financialYear: string;
  timeHorizons: TimeHorizon[];
  justification: string;
  selectedScenarios: NGFSScenarioId[];
  hazardOverlayMode: HazardOverlayMode;
  selectedHazards: HazardType[];
  createdAt: Date;
  updatedAt: Date;
};

export type AssetExistingMitigation =
  | "SEA_WALL"
  | "ON_SITE_DRAINAGE"
  | "BACKUP_POWER"
  | "FIRE_BREAKS"
  | "REINFORCED_ROOFING"
  | "ELEVATED_STRUCTURE"
  | "FLOOD_BARRIERS"
  | "DESALINATION"
  | "OTHER";

export type AssetEnergyDependency =
  | "GRID_ELECTRICITY"
  | "NATURAL_GAS"
  | "DIESEL"
  | "RENEWABLES"
  | "MIXED";

export type ScenarioAsset = {
  _id?: string;
  company: string;
  financialYear: string;
  name: string;
  latitude: number;
  longitude: number;
  category: AssetCategory;
  description: string;
  resilience: ResilienceParams;
  vulnerabilityModifier: "LOW" | "MEDIUM" | "HIGH";
  // ── Phase 1 extension: financial data for physical risk quantification ──
  replacementValue?: number;
  dailyRevenueAtRisk?: number;
  businessInterruptionValue?: number;
  // ── Phase 1 extension: vulnerability data for H×E×V framework ──
  constructionYear?: number;
  buildingStandard?: string;
  equipmentElevation?: "BASEMENT" | "GROUND" | "ELEVATED" | "ROOF";
  existingMitigations?: AssetExistingMitigation[];
  // ── Phase 1 extension: transition risk dependency ──
  energySourceDependency?: AssetEnergyDependency;
  createdAt: Date;
  updatedAt: Date;
};

export type NGFSScenarioDef = {
  id: NGFSScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  warmingPath: string;
  color: string;
};

export type HazardDef = {
  id: HazardType;
  label: string;
  color: string;
  description: string;
};

export type TransitionRiskCategory = "POLICY" | "TECHNOLOGY" | "MARKET" | "LEGAL";

export type TransitionRiskZone = "MATERIAL" | "RECOMMENDED" | "LIBRARY";

export type TransitionRiskDef = {
  id: string;
  name: string;
  category: TransitionRiskCategory;
  description: string;
  applicableTo: AssetCategory[];
  source: string;
};

export type TransitionRisk = {
  _id?: string;
  company: string;
  financialYear: string;
  riskId: string;
  name: string;
  category: TransitionRiskCategory;
  description: string;
  applicableTo: AssetCategory[];
  zone: TransitionRiskZone;
  isCustom: boolean;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 3: Financial Quantification ──

export type Likelihood = "RARE" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "ALMOST_CERTAIN";

export type Severity = "INSIGNIFICANT" | "MINOR" | "MODERATE" | "MAJOR" | "SEVERE";

export type FinancialImpactMode = "EXACT" | "RANGE";

export type ProbabilityMode = "EXACT" | "RANGE";

export type TimeHorizonLabel = "SHORT" | "MEDIUM" | "LONG";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

export type TimeHorizonQuantification = {
  likelihood: Likelihood | "";
  severity: Severity | "";
  impactMode: FinancialImpactMode;
  exactAmount: number | "";
  minAmount: number | "";
  maxAmount: number | "";
  probabilityMode: ProbabilityMode;
  probabilityExact: number | "";
  probabilityMin: number | "";
  probabilityMax: number | "";
  notes: string;
};

export type RiskQuantification = {
  _id?: string;
  company: string;
  financialYear: string;
  riskId: string;
  riskName: string;
  category: TransitionRiskCategory;
  horizons: Record<TimeHorizonLabel, TimeHorizonQuantification>;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 4: Physical Risk Outputs & Resilience Evaluation ──

export type ExposureLevel = "LOW" | "MEDIUM" | "HIGH";

export type PerilImpact = {
  hazardType: HazardType;
  financialImpact: number;
  assetCount: number;
};

export type PhysicalRiskOutput = {
  _id?: string;
  company: string;
  financialYear: string;
  totalAssetValue: number;
  perilImpacts: PerilImpact[];
  totalClimateImpact: number;
  capexAdaptationGap: number;
  adjustedValue: number;
  vulnerabilityMatrix: Record<ExposureLevel, Record<"LOW" | "MEDIUM" | "HIGH", number>>;
  createdAt: Date;
  updatedAt: Date;
};

export type ResilienceEvaluation = {
  _id?: string;
  company: string;
  financialYear: string;
  resourceFlexibility: string;
  diversificationOptions: string;
  capitalReallocation: string;
  overallReadiness: string;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 5: Opportunity Sandbox (Risk-to-Opportunity Mapping) ──

export type OpportunityCategory = "PRODUCTS_SERVICES" | "ENERGY_SOURCE" | "RESOURCE_EFFICIENCY" | "MARKETS";

export type OpportunityDef = {
  id: string;
  name: string;
  category: OpportunityCategory;
  description: string;
  mitigatesRiskCategories: TransitionRiskCategory[];
  source: string;
  solutionInfo?: {
    source: string;
    sector: string;
    cluster: string;
    effectivenessTCO2ePerUnit: number | null;
    costUsdPerTCO2e: number | null;
    adoptionUnit: string;
  };
};

export type MappedOpportunity = {
  _id?: string;
  company: string;
  financialYear: string;
  opportunityId: string;
  opportunityName: string;
  category: OpportunityCategory;
  mappedRiskId: string;
  mappedRiskName: string;
  notes: string;
  solutionInfo?: {
    source: string;
    sector: string;
    cluster: string;
    effectivenessTCO2ePerUnit: number | null;
    costUsdPerTCO2e: number | null;
    adoptionUnit: string;
  };
  transitionActionId?: string;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 6: Financial Modeler (Opportunity ROI) ──

export type PhaseFinancials = {
  opexSavings: number;
  newRevenue: number;
};

export type FinancialModelerRow = {
  opportunityId: string;
  opportunityName: string;
  category: OpportunityCategory;
  implementationCapex: number;
  short: PhaseFinancials;
  medium: PhaseFinancials;
  long: PhaseFinancials;
};

export type FinancialModelerData = {
  _id?: string;
  company: string;
  financialYear: string;
  rows: FinancialModelerRow[];
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 8: ERM Integration & Risk Matrix View ──

export type ERMMatrixLikelihood = "IMPOSSIBLE" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "ALMOST_CERTAIN";

export type ERMMatrixSeverity = "INSIGNIFICANT" | "MINOR" | "MODERATE" | "MAJOR" | "CATASTROPHIC";

export type ERMCorporateCategory =
  | "CREDIT_RISK"
  | "LIQUIDITY_RISK"
  | "OPERATIONAL_RISK"
  | "STRATEGIC_RISK"
  | "COMPLIANCE_RISK"
  | "REPUTATIONAL_RISK"
  | "MARKET_RISK"
  | "ENVIRONMENTAL_RISK";

export type ERMRiskEntry = {
  riskId: string;
  riskName: string;
  riskType: "TRANSITION" | "PHYSICAL";
  owner: string;
  reviewCycle: string;
  integratedIntoERM: boolean;
  corporateCategory: ERMCorporateCategory | "";
  matrixPosition: {
    likelihood: ERMMatrixLikelihood;
    severity: ERMMatrixSeverity;
  };
};

export type ERMIntegrationData = {
  _id?: string;
  company: string;
  financialYear: string;
  entries: ERMRiskEntry[];
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 9: Scenario Analysis Executive Summary ──

export type ExecutiveSummaryKPIs = {
  totalFootprint: number;
  strandedAssetRisk: number;
  carbonPriceExposure: number;
  transitionOpportunity: number;
  tfcdScenarioCount: number;
};

export type AutoCalculatedKPIs = {
  climateVaR: number;
  icaapRatio: number;
  icaapCompliant: boolean;
  mcP995VaR: number;
  physicalEAL: number;
  transitionVaR: number;
};

export type ScenarioMatrixEntry = {
  scenarioId: NGFSScenarioId;
  label: string;
  shortLabel: string;
  warmingPath: string;
  color: string;
  macroImpact: string;
  transitionRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
  physicalRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
};

export type ScenarioFinancialImpact = {
  scenarioId: NGFSScenarioId;
  label: string;
  color: string;
  revenueUpside: number;
  revenueDownside: number;
  carbonCostExposure: number;
};

export type AssumptionVariable =
  | "CARBON_PRICE"
  | "RENEWABLE_SHARE"
  | "EXTREME_WEATHER_FREQ"
  | "ENERGY_INTENSITY"
  | "STRANDED_ASSET_PCT";

export type ScenarioAssumption = {
  variable: AssumptionVariable;
  label: string;
  unit: string;
  values: Record<NGFSScenarioId, string>;
  frameworkReference: string;
};

export type ExecutiveSummaryData = {
  _id?: string;
  company: string;
  financialYear: string;
  assumptions: ScenarioAssumption[];
  notes: string;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 10: Climate Risks & Opportunities Summary ──

export type ReadinessStatus = "ACTIVE" | "IN_PROGRESS" | "PLANNING";

export type HeatLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type TransitionRiskRegisterRow = {
  riskId: string;
  riskName: string;
  category: TransitionRiskCategory;
  driver: string;
  timeHorizon: string;
  likelihood: string;
  impactAmount: number;
  heatLevel: HeatLevel;
  frameworkTags: string[];
};

export type PhysicalRiskRegisterRow = {
  hazardType: HazardType;
  hazardLabel: string;
  hazardCategory: "ACUTE" | "CHRONIC";
  driver: string;
  impactedAssets: number;
  financialImpact: number;
  heatLevel: HeatLevel;
  frameworkTags: string[];
};

export type OpportunityRegisterRow = {
  opportunityId: string;
  opportunityName: string;
  category: OpportunityCategory;
  potentialValue: number;
  readinessStatus: ReadinessStatus;
  mappedRiskName: string;
};

export type ROSummaryData = {
  _id?: string;
  company: string;
  financialYear: string;
  opportunityReadiness: Record<string, ReadinessStatus>;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
};

// ── Screen 7: Value Roadmap Dashboard ──

export type AnnualProjection = {
  year: number;
  capex: number;
  valueByCategory: Record<OpportunityCategory, number>;
};

export type CorporateKPI = {
  id: string;
  name: string;
  unit: string;
  targetYear: number;
  baselineValue: number;
  targetValue: number;
};

export type KPIAlignment = {
  _id?: string;
  company: string;
  financialYear: string;
  opportunityId: string;
  opportunityName: string;
  kpiId: string;
  kpiName: string;
  contributionValue: number;
  contributionUnit: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ValueRoadmap = {
  _id?: string;
  company: string;
  financialYear: string;
  projections: AnnualProjection[];
  totalCapex: number;
  totalValueCreated: number;
  avgPaybackYears: number;
  createdAt: Date;
  updatedAt: Date;
};
