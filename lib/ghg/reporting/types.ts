export type ReportingFramework = "IFRS_S1" | "IFRS_S2" | "TCFD" | "ASRS";

export type ReportStatus = "draft" | "review" | "final";

export type VariableSource =
  | "ghg_scope1"
  | "ghg_scope2"
  | "ghg_scope3"
  | "ghg_total"
  | "scenario_risk"
  | "scenario_opportunity"
  | "scenario_financial"
  | "materiality_score"
  | "transition_risk"
  | "physical_risk"
  | "policy_manual";

export type DynamicVariable = {
  tag: string;
  label: string;
  value: string | number;
  unit: string;
  source: VariableSource;
  lastUpdated: string;
};

export type ReportSection = {
  sectionId: string;
  title: string;
  order: number;
  content: string;
  variables: DynamicVariable[];
  status: "empty" | "ai_draft" | "edited" | "approved";
  lastEditedAt?: string;
};

export type ReportingDocument = {
  _id?: string;
  company: string;
  financialYear: string;
  framework: ReportingFramework;
  sections: ReportSection[];
  status: ReportStatus;
  syncSnapshot?: AggregatedData;
  createdAt: Date;
  updatedAt: Date;
};

export type PolicyVaultDocument = {
  _id?: string;
  company: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  chunks: PolicyChunk[];
  uploadedAt: Date;
};

export type PolicyChunk = {
  text: string;
  sectionRef?: string;
};

export type PeerBenchmark = {
  _id?: string;
  framework: ReportingFramework;
  sectionId: string;
  companyName: string;
  sector: string;
  year: number;
  content: string;
  sourceUrl: string;
};

export type AggregatedData = {
  ghg: {
    scope1Total: number;
    scope2Total: number;
    scope3Total: number;
    grandTotal: number;
    categories: { name: string; emissions: number; scope: number }[];
  };
  scenario: {
    transitionRisks: { name: string; category: string; impact: number }[];
    physicalRisks: { hazardType: string; financialImpact: number }[];
    opportunities: { name: string; category: string; potentialValue: number }[];
    totalRisk: number;
    totalOpportunity: number;
  };
  financial: {
    totalCapex: number;
    totalValueCreated: number;
    paybackYears: number;
  };
  materiality: {
    materialTopics: { name: string; score: number }[];
    standard: string;
  };
};
