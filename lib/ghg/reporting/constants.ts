import type { ReportingFramework } from "./types";

export type FrameworkSection = {
  id: string;
  title: string;
  description: string;
};

export const FRAMEWORK_SECTIONS: Record<ReportingFramework, FrameworkSection[]> = {
  IFRS_S1: [
    { id: "s1_governance", title: "Governance", description: "Board oversight and management's role in assessing climate risks" },
    { id: "s1_strategy", title: "Strategy", description: "How climate-related risks and opportunities affect the business" },
    { id: "s1_risk_management", title: "Risk Management", description: "Processes for identifying, assessing, and managing climate risks" },
    { id: "s1_metrics_targets", title: "Metrics & Targets", description: "Metrics and targets used to assess climate performance" },
  ],
  IFRS_S2: [
    { id: "s2_governance", title: "Governance", description: "Board oversight of climate-related risks and opportunities" },
    { id: "s2_strategy", title: "Strategy", description: "Climate resilience and transition plans" },
    { id: "s2_risk_management", title: "Risk Management", description: "Identifying, assessing, and prioritizing climate risks" },
    { id: "s2_metrics_targets", title: "Metrics & Targets", description: "GHG emissions, climate-related transition risks, and physical risks" },
  ],
  TCFD: [
    { id: "tcfd_governance", title: "Governance", description: "Board's role in overseeing climate risks" },
    { id: "tcfd_strategy", title: "Strategy", description: "Impacts of climate on business, strategy, and financial planning" },
    { id: "tcfd_risk_management", title: "Risk Management", description: "Processes for managing climate risks" },
    { id: "tcfd_metrics_targets", title: "Metrics & Targets", description: "Metrics and targets to assess climate performance" },
  ],
  ASRS: [
    { id: "asrs_governance", title: "Governance", description: "Board governance and oversight of sustainability risks" },
    { id: "asrs_strategy", title: "Strategy", description: "Strategy and risk management for sustainability matters" },
    { id: "asrs_risk_management", title: "Risk Management", description: "Processes for identifying and managing sustainability risks" },
    { id: "asrs_metrics_targets", title: "Metrics & Targets", description: "Metrics, targets, and climate-related financial disclosures" },
  ],
};

export const FRAMEWORK_LABELS: Record<ReportingFramework, string> = {
  IFRS_S1: "IFRS S1 — General Requirements",
  IFRS_S2: "IFRS S2 — Climate-related Disclosures",
  TCFD: "TCFD — Task Force on Climate-related Financial Disclosures",
  ASRS: "ASRS — Australian Sustainability Reporting Standards",
};

export const FRAMEWORK_DESCRIPTIONS: Record<ReportingFramework, string> = {
  IFRS_S1: "ISSB's general standard for sustainability-related financial disclosures. Provides the foundation for all sustainability-related reporting.",
  IFRS_S2: "ISSB's climate-specific standard. Builds on TCFD recommendations with mandatory climate-related disclosures.",
  TCFD: "Four-pillar framework (Governance, Strategy, Risk Management, Metrics & Targets) for climate-related financial disclosures.",
  ASRS: "Australian mandatory climate reporting standards aligned with ISSB, effective for large entities from FY2024.",
};

export const FRAMEWORK_ICONS: Record<ReportingFramework, string> = {
  IFRS_S1: "Globe",
  IFRS_S2: "Thermometer",
  TCFD: "Shield",
  ASRS: "Map",
};

export const VARIABLE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  ghg_scope1: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
  ghg_scope2: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  ghg_scope3: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  ghg_total: { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  scenario_risk: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  scenario_opportunity: { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
  scenario_financial: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
  materiality_score: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
  transition_risk: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
  physical_risk: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
  policy_manual: { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" },
};

export const SECTORS = [
  "Energy", "Utilities", "Materials", "Industrials", "Consumer Discretionary",
  "Consumer Staples", "Health Care", "Financials", "Information Technology",
  "Telecommunication Services", "Real Estate", "Transportation", "Agriculture",
];

export const DEFAULT_SYNC_STEPS = [
  "Connecting to GHG Inventory...",
  "Aggregating Scope 1, 2 & 3 emissions...",
  "Pulling scenario analysis data...",
  "Loading risk quantifications...",
  "Importing opportunity mappings...",
  "Syncing materiality assessments...",
  "Preparing Smart Canvas...",
];
