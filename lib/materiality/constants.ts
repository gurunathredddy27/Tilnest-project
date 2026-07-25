import type { ReportingStandard, MaterialityApproach, MaterialityWizardStep, IROType, IROStatus, TimeHorizon, MaterialityCategory, FinancialTier, QualitativeImpact, NormalizedRating, ActionCategory } from "./types";

export const REPORTING_STANDARDS: { value: ReportingStandard; label: string; description: string }[] = [
  { value: "GRI", label: "GRI Standards", description: "Global Reporting Initiative" },
  { value: "ISSB", label: "ISSB / IFRS S1-S2", description: "International Sustainability Standards Board" },
  { value: "ESRS", label: "ESRS", description: "European Sustainability Reporting Standards" },
];

export const MATERIALITY_APPROACHES: { value: MaterialityApproach; label: string; description: string }[] = [
  {
    value: "DOUBLE",
    label: "Double Materiality",
    description: "Assess both impact on people/planet and financial risk to the company",
  },
  {
    value: "SINGLE_IMPACT",
    label: "Single — Impact Only",
    description: "Assess only the impact of the company on the environment and society",
  },
  {
    value: "SINGLE_FINANCIAL",
    label: "Single — Financial Only",
    description: "Assess only the financial risk from sustainability factors",
  },
];

export const WIZARD_STEPS: { key: MaterialityWizardStep; label: string; number: number }[] = [
  { key: "COMPANY_PROFILE", label: "Company Profile", number: 1 },
  { key: "STAKEHOLDERS", label: "Stakeholders", number: 2 },
  { key: "IRO_REGISTER", label: "IRO Register", number: 3 },
  { key: "SCORING", label: "Scoring", number: 4 },
  { key: "FINANCIAL", label: "Financial", number: 5 },
  { key: "RESULTS", label: "Results", number: 6 },
];

export const STAKEHOLDER_CATEGORIES: { value: string; label: string }[] = [
  { value: "CUSTOMER", label: "Customer" },
  { value: "SUPPLIER", label: "Supplier" },
  { value: "INVESTOR", label: "Investor" },
  { value: "COMMUNITY", label: "Community" },
  { value: "REGULATOR", label: "Regulator" },
  { value: "EMPLOYEE", label: "Employee" },
  { value: "NGO", label: "NGO" },
  { value: "MEDIA", label: "Media" },
  { value: "OTHER", label: "Other" },
];

export const DEFAULT_STAKEHOLDER_GROUPS = [
  "Customers",
  "Suppliers",
  "Employees",
  "Investors & Shareholders",
  "Local Communities",
  "Regulators",
  "NGOs",
  "Media",
];

export const IRO_TYPE_OPTIONS: { value: IROType; label: string }[] = [
  { value: "IMPACT_POSITIVE", label: "Impact - Positive" },
  { value: "IMPACT_NEGATIVE", label: "Impact - Negative" },
  { value: "RISK", label: "Risk" },
  { value: "OPPORTUNITY", label: "Opportunity" },
];

export const STATUS_OPTIONS: { value: IROStatus; label: string }[] = [
  { value: "ACTUAL", label: "Actual" },
  { value: "POTENTIAL", label: "Potential" },
];

export const TIME_HORIZON_OPTIONS: { value: TimeHorizon; label: string }[] = [
  { value: "SHORT_TERM", label: "Short-term (<1yr)" },
  { value: "MEDIUM_TERM", label: "Medium-term (1-5yrs)" },
  { value: "LONG_TERM", label: "Long-term (>5yrs)" },
];

export const MATERIALITY_THRESHOLDS: { min: number; max: number; category: MaterialityCategory; label: string; color: string }[] = [
  { min: 15, max: 25, category: "HIGHLY_MATERIAL", label: "Highly Material", color: "text-red-600 bg-red-50" },
  { min: 8, max: 14, category: "MATERIAL", label: "Material", color: "text-amber-600 bg-amber-50" },
  { min: 4, max: 7, category: "MODERATELY_MATERIAL", label: "Moderately Material", color: "text-blue-600 bg-blue-50" },
  { min: 1, max: 3, category: "LOW_MATERIALITY", label: "Low Materiality", color: "text-gray-500 bg-gray-50" },
];

export function getMaterialityCategory(score: number): { category: MaterialityCategory; label: string; color: string } {
  for (const t of MATERIALITY_THRESHOLDS) {
    if (score >= t.min && score <= t.max) return { category: t.category, label: t.label, color: t.color };
  }
  return { category: "LOW_MATERIALITY", label: "Low Materiality", color: "text-gray-500 bg-gray-50" };
}

export const FINANCIAL_TIER_OPTIONS: { value: FinancialTier; label: string; description: string }[] = [
  { value: "TIER_1", label: "Qualitative", description: "Simple T-shirt sizing" },
  { value: "TIER_2", label: "Percentage Bands", description: "Revenue % impact × probability" },
  { value: "TIER_3", label: "Quantitative", description: "Exact dollar figures (min/max)" },
];

export const QUALITATIVE_IMPACT_OPTIONS: { value: QualitativeImpact; label: string; score: number }[] = [
  { value: "VERY_LOW", label: "Very Low", score: 1 },
  { value: "LOW", label: "Low", score: 2 },
  { value: "MEDIUM", label: "Medium", score: 3 },
  { value: "HIGH", label: "High", score: 4 },
  { value: "VERY_HIGH", label: "Very High", score: 5 },
];

export const REVENUE_IMPACT_BANDS: { value: string; label: string; midpoint: number }[] = [
  { value: "LT_1", label: "<1%", midpoint: 0.5 },
  { value: "1_5", label: "1-5%", midpoint: 3 },
  { value: "5_10", label: "5-10%", midpoint: 7.5 },
  { value: "10_25", label: "10-25%", midpoint: 17.5 },
  { value: "GT_25", label: ">25%", midpoint: 30 },
];

export const PROBABILITY_BANDS: { value: string; label: string; midpoint: number }[] = [
  { value: "LT_10", label: "<10%", midpoint: 5 },
  { value: "10_25", label: "10-25%", midpoint: 17.5 },
  { value: "25_50", label: "25-50%", midpoint: 37.5 },
  { value: "50_75", label: "50-75%", midpoint: 62.5 },
  { value: "GT_75", label: ">75%", midpoint: 85 },
];

export const NORMALIZED_RATING_OPTIONS: { value: NormalizedRating; label: string; color: string }[] = [
  { value: "LOW", label: "Low", color: "text-green-600 bg-green-50" },
  { value: "MEDIUM", label: "Medium", color: "text-amber-600 bg-amber-50" },
  { value: "HIGH", label: "High", color: "text-red-600 bg-red-50" },
];

export function computeNormalizedRating(entry: {
  tier: FinancialTier;
  qualitativeImpact?: QualitativeImpact;
  revenueImpactBand?: string;
  probabilityBand?: string;
  minDollarImpact?: number;
  maxDollarImpact?: number;
}): { score: number; rating: NormalizedRating } {
  let rawScore = 3;

  if (entry.tier === "TIER_1") {
    const opt = QUALITATIVE_IMPACT_OPTIONS.find((o) => o.value === entry.qualitativeImpact);
    rawScore = opt?.score ?? 3;
  } else if (entry.tier === "TIER_2") {
    const rev = REVENUE_IMPACT_BANDS.find((b) => b.value === entry.revenueImpactBand);
    const prob = PROBABILITY_BANDS.find((b) => b.value === entry.probabilityBand);
    const impact = rev?.midpoint ?? 5;
    const probability = prob?.midpoint ?? 30;
    const expected = (impact / 100) * (probability / 100) * 100;
    rawScore = expected <= 1 ? 1 : expected <= 5 ? 2 : expected <= 15 ? 3 : expected <= 30 ? 4 : 5;
  } else if (entry.tier === "TIER_3") {
    const min = entry.minDollarImpact ?? 0;
    const max = entry.maxDollarImpact ?? 0;
    const avg = (min + max) / 2;
    rawScore = avg <= 10000 ? 1 : avg <= 100000 ? 2 : avg <= 500000 ? 3 : avg <= 1000000 ? 4 : 5;
  }

  const score = Math.min(5, Math.max(1, Math.round(rawScore)));
  let rating: NormalizedRating;
  if (score <= 2) rating = "LOW";
  else if (score === 3) rating = "MEDIUM";
  else rating = "HIGH";

  return { score, rating };
}

export const DEFAULT_THRESHOLD = 8;

export function getActionCategory(
  impactScore: number,
  financialScore: number,
  impactThreshold: number,
  financialThreshold: number
): ActionCategory {
  if (impactScore >= impactThreshold && financialScore >= financialThreshold) {
    return "DISCLOSURE_REQUIRED";
  }
  return "INTERNAL_MONITORING";
}

export function requiresThresholdJustification(value: number, defaultValue: number = DEFAULT_THRESHOLD): boolean {
  return Math.abs(value - defaultValue) > 3;
}

export const BASELINE_ESG_TOPICS = [
  "GHGEmissions",
  "ClimateAdaptation",
  "EnergyEfficiency",
  "WaterUse",
  "WasteManagement",
  "Biodiversity",
  "PollutionPrevention",
  "CircularEconomy",
  "SupplyChainManagement",
  "LaborPractices",
  "HealthAndSafety",
  "HumanRights",
  "CommunityEngagement",
  "ProductQuality",
  "DataPrivacy",
  "BusinessEthics",
  "DiversityAndInclusion",
  "Innovation",
  "StakeholderEngagement",
  "RiskManagement",
];
