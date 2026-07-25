export const ESRS_TOPICS: { code: string; label: string; category: string }[] = [
  { code: "ESRS E1", label: "Climate Change", category: "Environmental" },
  { code: "ESRS E2", label: "Pollution", category: "Environmental" },
  { code: "ESRS E3", label: "Water & Marine Resources", category: "Environmental" },
  { code: "ESRS E4", label: "Biodiversity & Ecosystems", category: "Environmental" },
  { code: "ESRS E5", label: "Resource Use & Circular Economy", category: "Environmental" },
  { code: "ESRS S1", label: "Own Workforce", category: "Social" },
  { code: "ESRS S2", label: "Workers in the Value Chain", category: "Social" },
  { code: "ESRS S3", label: "Affected Communities", category: "Social" },
  { code: "ESRS S4", label: "Consumers & End-users", category: "Social" },
  { code: "ESRS G1", label: "Business Conduct", category: "Governance" },
];

export const GRI_TOPICS: { code: string; label: string; category: string }[] = [
  { code: "GRI 201", label: "Economic Performance", category: "Economic" },
  { code: "GRI 202", label: "Market Presence", category: "Economic" },
  { code: "GRI 203", label: "Indirect Economic Impacts", category: "Economic" },
  { code: "GRI 204", label: "Procurement Practices", category: "Economic" },
  { code: "GRI 205", label: "Anti-corruption", category: "Economic" },
  { code: "GRI 301", label: "Materials", category: "Environmental" },
  { code: "GRI 302", label: "Energy", category: "Environmental" },
  { code: "GRI 303", label: "Water & Effluents", category: "Environmental" },
  { code: "GRI 304", label: "Biodiversity", category: "Environmental" },
  { code: "GRI 305", label: "Emissions", category: "Environmental" },
  { code: "GRI 306", label: "Waste", category: "Environmental" },
  { code: "GRI 308", label: "Supplier Environmental Assessment", category: "Environmental" },
  { code: "GRI 401", label: "Employment", category: "Social" },
  { code: "GRI 403", label: "Occupational Health & Safety", category: "Social" },
  { code: "GRI 404", label: "Training & Education", category: "Social" },
  { code: "GRI 405", label: "Diversity & Equal Opportunity", category: "Social" },
  { code: "GRI 406", label: "Non-discrimination", category: "Social" },
  { code: "GRI 413", label: "Local Communities", category: "Social" },
  { code: "GRI 414", label: "Supplier Social Assessment", category: "Social" },
  { code: "GRI 415", label: "Public Policy", category: "Social" },
  { code: "GRI 416", label: "Customer Health & Safety", category: "Social" },
  { code: "GRI 418", label: "Customer Privacy", category: "Social" },
];

export const ISSB_TOPICS: { code: string; label: string; category: string }[] = [
  { code: "IFRS S1", label: "General Sustainability Disclosures", category: "General" },
  { code: "IFRS S2", label: "Climate-related Disclosures", category: "Environmental" },
];

export function getReferencesForStandard(standard: string): { code: string; label: string; category: string }[] {
  if (standard === "ESRS") return ESRS_TOPICS;
  if (standard === "GRI") return GRI_TOPICS;
  if (standard === "ISSB") return ISSB_TOPICS;
  return ESRS_TOPICS;
}
