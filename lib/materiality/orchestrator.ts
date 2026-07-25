import type { Assessment } from "./types";

export function buildAssessment(params: {
  company: string;
  userEmail: string;
  financialYear: string;
  standard: Assessment["standard"];
  approach: Assessment["approach"];
  geography: string;
  industryCodeType: Assessment["industryCodeType"];
  industryCode: string;
  industryDescription: string;
  activities: Assessment["activities"];
}): Assessment {
  const now = new Date();
  return {
    company: params.company,
    userEmail: params.userEmail,
    financialYear: params.financialYear,
    standard: params.standard,
    approach: params.approach,
    geography: params.geography,
    industryCodeType: params.industryCodeType,
    industryCode: params.industryCode,
    industryDescription: params.industryDescription,
    activities: params.activities,
    status: "draft",
    createdAt: now,
    updatedAt: now,
  };
}
