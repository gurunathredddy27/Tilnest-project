export type ReportingStandard = "GRI" | "ISSB" | "ESRS";
export type MaterialityApproach = "DOUBLE" | "SINGLE_IMPACT" | "SINGLE_FINANCIAL";
export type IndustryCodeType = "GICS" | "NACE";
export type ValueChainSegment = "UPSTREAM" | "OPERATIONS" | "DOWNSTREAM";
export type AssessmentStatus = "draft" | "completed" | "approved";

export type Activity = {
  id: string;
  label: string;
  segment: ValueChainSegment;
  custom: boolean;
};

export type MaterialityWizardStep =
  | "COMPANY_PROFILE"
  | "STAKEHOLDERS"
  | "IRO_REGISTER"
  | "SCORING"
  | "FINANCIAL"
  | "RESULTS";

export type CompanyProfileTab = "SETUP" | "VALUE_CHAIN";

export type IndustrySuggestion = {
  value: string;
  label: string;
  score?: number;
};

export type IndustrySuggestions = {
  nace: IndustrySuggestion | null;
  gics: IndustrySuggestion | null;
};

export type StakeholderCategory =
  | "CUSTOMER"
  | "SUPPLIER"
  | "INVESTOR"
  | "COMMUNITY"
  | "REGULATOR"
  | "EMPLOYEE"
  | "NGO"
  | "MEDIA"
  | "OTHER";

export type ImpactWeights = {
  proximity: number;
  dependency: number;
  inabilityToRecover: number;
};

export type FinancialWeights = {
  capitalExposure: number;
  strategicInfluence: number;
  businessDependency: number;
};

export type StakeholderGroup = {
  id: string;
  name: string;
  category: StakeholderCategory;
  email?: string;
  organization?: string;
  impactBucket: boolean;
  financialBucket: boolean;
  vulnerability?: number;
  proximity?: number;
  influence?: number;
  interest?: number;
  prioritizationScore?: number;
  sendSurvey: boolean;
  impactWeights?: ImpactWeights;
  financialWeights?: FinancialWeights;
  surveyToken?: string;
  surveySentAt?: string;
  surveySubmittedAt?: string;
};

export type SurveyBucket = "impact" | "financial" | "both";
export type SurveyTrack = "impact" | "financial" | "combined";
export type SurveyScreen = "welcome" | "assessment" | "review" | "success";

export const RATING_TILE_LABELS: Record<number, string> = {
  1: "Minimal",
  2: "Low",
  3: "Moderate",
  4: "High",
  5: "Severe",
};

export const RATING_TILE_COLORS: Record<number, { base: string; selected: string }> = {
  1: { base: "bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-400", selected: "bg-gray-100 text-gray-800 border-gray-500 ring-2 ring-gray-300" },
  2: { base: "bg-blue-50/60 text-blue-600 border-blue-200 hover:border-blue-400", selected: "bg-blue-50 text-blue-800 border-blue-500 ring-2 ring-blue-300" },
  3: { base: "bg-amber-50/60 text-amber-600 border-amber-200 hover:border-amber-400", selected: "bg-amber-50 text-amber-800 border-amber-500 ring-2 ring-amber-300" },
  4: { base: "bg-orange-50/60 text-orange-600 border-orange-200 hover:border-orange-400", selected: "bg-orange-50 text-orange-800 border-orange-500 ring-2 ring-orange-300" },
  5: { base: "bg-red-50/60 text-red-600 border-red-200 hover:border-red-400", selected: "bg-red-50 text-red-800 border-red-500 ring-2 ring-red-300" },
};

export const TRACK_COLORS: Record<SurveyTrack, { bg: string; text: string; border: string; ring: string; badge: string }> = {
  impact: { bg: "bg-[#0B8F72]", text: "text-[#0B8F72]", border: "border-[#0B8F72]", ring: "ring-[#0B8F72]/30", badge: "bg-[#0B8F72]/10 text-[#0B8F72]" },
  financial: { bg: "bg-blue-600", text: "text-blue-600", border: "border-blue-600", ring: "ring-blue-600/30", badge: "bg-blue-600/10 text-blue-600" },
  combined: { bg: "bg-[#0F2F4A]", text: "text-[#0F2F4A]", border: "border-[#0F2F4A]", ring: "ring-[#0F2F4A]/30", badge: "bg-[#0F2F4A]/10 text-[#0F2F4A]" },
};

export type SurveyRatingScale = 1 | 2 | 3 | 4 | 5;

export type ImpactRating = {
  scale: SurveyRatingScale;
  scope: SurveyRatingScale;
  irremediability: SurveyRatingScale;
};

export type FinancialRating = {
  strategicRisk: SurveyRatingScale;
  enterpriseValue: SurveyRatingScale;
};

export type SurveyActivityRating = {
  activityId: string;
  activityLabel: string;
  segment: ValueChainSegment;
  impact?: ImpactRating;
  financial?: FinancialRating;
};

export type SurveyResponse = {
  token: string;
  assessmentId: string;
  stakeholderGroupId: string;
  stakeholderGroupName: string;
  ratings: SurveyActivityRating[];
  submittedAt: Date;
};

export type IROType = "IMPACT_POSITIVE" | "IMPACT_NEGATIVE" | "RISK" | "OPPORTUNITY";

export type IROStatus = "ACTUAL" | "POTENTIAL";

export type TimeHorizon = "SHORT_TERM" | "MEDIUM_TERM" | "LONG_TERM";

export type IRORegisterEntry = {
  id: string;
  topicId: string;
  topicLabel: string;
  topicSegment: ValueChainSegment;
  type: IROType;
  valueChainMapping: ValueChainSegment;
  status: IROStatus;
  timeHorizon: TimeHorizon;
  esrsReferences: string[];
  assignedRole?: string;
};

export type ActivityBaseline = {
  activityId: string;
  activityLabel: string;
  segment: ValueChainSegment;
  impactScale: number;
  impactScope: number;
  impactIrremediability: number;
  financialStrategicRisk: number;
  financialEnterpriseValue: number;
  respondentCount: number;
};

export type BaselineSummary = {
  totalActivities: number;
  activities: ActivityBaseline[];
  overallImpactScore: number;
  overallFinancialScore: number;
  respondentCount: number;
};

export type MaterialityCategory = "HIGHLY_MATERIAL" | "MATERIAL" | "MODERATELY_MATERIAL" | "LOW_MATERIALITY";

export type ScoringEntry = {
  id: string;
  topicId: string;
  topicLabel: string;
  topicSegment: ValueChainSegment;
  iroType: IROType;
  iroStatus: IROStatus;
  assignedRole?: string;

  // Stakeholder baseline (read-only)
  baselineScale?: number;
  baselineScope?: number;
  baselineIrremediability?: number;
  baselineFinancialScore?: number;

  // SME impact inputs
  finalScale?: SurveyRatingScale;
  finalScope?: SurveyRatingScale;
  finalIrremediability?: SurveyRatingScale;
  likelihood?: SurveyRatingScale;
  deviationJustification?: string;

  // SME financial inputs
  financialMagnitude?: SurveyRatingScale;
  financialLikelihood?: SurveyRatingScale;
  divergenceJustification?: string;

  // Computed (auto)
  severity?: number;
  finalImpactScore?: number;
  finalFinancialScore?: number;
  materialityCategory?: MaterialityCategory;
};

export type FinancialTier = "TIER_1" | "TIER_2" | "TIER_3";

export type NormalizedRating = "LOW" | "MEDIUM" | "HIGH";

export type QualitativeImpact = "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

export type FinancialEntry = {
  id: string;
  topicId: string;
  topicLabel: string;
  topicSegment: ValueChainSegment;
  tier: FinancialTier;

  // Tier 1: Qualitative
  qualitativeImpact?: QualitativeImpact;

  // Tier 2: Percentage Bands
  revenueImpactBand?: string;
  probabilityBand?: string;

  // Tier 3: Quantitative
  minDollarImpact?: number;
  maxDollarImpact?: number;

  // Computed
  normalizedScore?: number;
  normalizedRating?: NormalizedRating;
};

export type ThresholdConfig = {
  impactThreshold: number;
  financialThreshold: number;
  impactJustification?: string;
  financialJustification?: string;
};

export type SignOff = {
  signedBy: string;
  signedAt: Date;
  signature?: string;
};

export type ActionCategory = "DISCLOSURE_REQUIRED" | "INTERNAL_MONITORING";

export type AuditLogEntry = {
  timestamp: Date;
  action: "created" | "updated" | "signoff" | "unfreeze";
  changedBy: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
};

export type MatrixPoint = {
  topicId: string;
  topicLabel: string;
  x: number;
  y: number;
  score: number;
  actionCategory: ActionCategory;
};

export type Assessment = {
  _id?: string;
  company: string;
  userEmail: string;
  financialYear: string;
  standard: ReportingStandard;
  approach: MaterialityApproach;
  geography: string;
  industryCodeType: IndustryCodeType;
  industryCode: string;
  industryDescription: string;
  activities: Activity[];
  stakeholders?: StakeholderGroup[];
  iroEntries?: IRORegisterEntry[];
  scoringEntries?: ScoringEntry[];
  financialEntries?: FinancialEntry[];
  thresholdConfig?: ThresholdConfig;
  signOff?: SignOff;
  status: AssessmentStatus;
  lastStep?: MaterialityWizardStep;
  snapshot?: Assessment;
  changeLog?: AuditLogEntry[];
  createdAt: Date;
  updatedAt: Date;
};
