import type {
  NGFSScenarioDef,
  HazardDef,
  AssetCategory,
  ResilienceLevel,
  TransitionRiskCategory,
  TransitionRiskDef,
  Likelihood,
  Severity,
  TimeHorizonLabel,
  TimeHorizonQuantification,
  RiskLevel,
  HazardType,
  ExposureLevel,
  OpportunityCategory,
  OpportunityDef,
  CorporateKPI,
  FinancialModelerRow,
  ERMMatrixLikelihood,
  ERMMatrixSeverity,
  ERMCorporateCategory,
  NGFSScenarioId,
  AssumptionVariable,
  ScenarioAssumption,
  ReadinessStatus,
  HeatLevel,
} from "./types";

export const NGFS_SCENARIOS: NGFSScenarioDef[] = [
  {
    id: "NGFS_BELOW_2C",
    label: "Below 2°C",
    shortLabel: "<2°C",
    description:
      "Immediate, orderly global transition to net-zero. Strongest policy action — carbon pricing, mandated phase-outs, green investment surge. Warming limited to ~1.5°C.",
    warmingPath: "~1.5°C by 2100",
    color: "#10B981",
  },
  {
    id: "NGFS_NET_ZERO_2050",
    label: "Net Zero 2050",
    shortLabel: "NZ 2050",
    description:
      "Delayed but ambitious action. Moderate policy until 2030, then rapid decarbonization. Global net-zero CO₂ by 2050. Warming ~1.8°C with temporary overshoot.",
    warmingPath: "~1.8°C by 2100",
    color: "#3B82F6",
  },
  {
    id: "NGFS_DELAYED_TRANSITION",
    label: "Delayed Transition",
    shortLabel: "Delayed",
    description:
      "No climate policy until 2030, then abrupt, disorderly global transition. Sharp carbon price spike, stranded assets, economic disruption. Same warming outcome as Net Zero 2050 but with higher transition risk.",
    warmingPath: "~1.8°C by 2100",
    color: "#F59E0B",
  },
  {
    id: "NGFS_NDCS",
    label: "Nationally Determined Contributions",
    shortLabel: "NDCs",
    description:
      "Countries meet their Paris Agreement pledges but no further action. Fragmented policy, inconsistent carbon pricing. Warming ~2.4°C — insufficient for Paris goals.",
    warmingPath: "~2.4°C by 2100",
    color: "#F97316",
  },
  {
    id: "NGFS_CURRENT_POLICIES",
    label: "Current Policies",
    shortLabel: "Current",
    description:
      "Based on policies enacted as of 2023. No additional climate action beyond what is already legislated. Warming ~2.7°C — well above Paris targets.",
    warmingPath: "~2.7°C by 2100",
    color: "#EF4444",
  },
];

export const SCENARIO_ALIASES: Record<string, string> = {
  NGFS_CURRENT_POLICIES: "Hot House World",
};

export const HAZARD_TYPES: HazardDef[] = [
  {
    id: "COASTAL_FLOODING",
    label: "Coastal Flooding",
    color: "#2563EB",
    description: "Storm surge and tidal flooding affecting coastal assets",
  },
  {
    id: "RIVERINE_FLOODING",
    label: "Riverine Flooding",
    color: "#0EA5E9",
    description: "River overflow from extreme precipitation events",
  },
  {
    id: "URBAN_FLOOD",
    label: "Urban Flood",
    color: "#06B6D4",
    description: "Surface water flooding in built-up areas from intense rainfall",
  },
  {
    id: "BUSHFIRE",
    label: "Bushfire / Wildfire",
    color: "#DC2626",
    description: "Wildfire risk to assets in fire-prone vegetation zones",
  },
  {
    id: "EXTREME_HEAT",
    label: "Extreme Heat",
    color: "#EA580C",
    description: "Prolonged heatwaves exceeding infrastructure design tolerances",
  },
  {
    id: "SEA_LEVEL_RISE",
    label: "Sea Level Rise",
    color: "#7C3AED",
    description: "Long-term coastal inundation from rising sea levels",
  },
  {
    id: "DROUGHT",
    label: "Drought",
    color: "#D97706",
    description: "Prolonged water scarcity affecting operations, agriculture, and supply chains",
  },
];

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  DIRECT_OPERATIONS: "Direct Operations",
  UPSTREAM: "Upstream",
  DOWNSTREAM: "Downstream",
};

export const ASSET_CATEGORY_COLORS: Record<AssetCategory, { bg: string; text: string }> = {
  DIRECT_OPERATIONS: { bg: "bg-blue-100", text: "text-blue-700" },
  UPSTREAM: { bg: "bg-amber-100", text: "text-amber-700" },
  DOWNSTREAM: { bg: "bg-purple-100", text: "text-purple-700" },
};

export const RESILIENCE_LABELS: Record<ResilienceLevel, string> = {
  NONE: "None",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const DEFAULT_TIME_HORIZONS = [
  { label: "Short-term", minYears: 0, maxYears: 3 },
  { label: "Medium-term", minYears: 3, maxYears: 10 },
  { label: "Long-term", minYears: 10, maxYears: 30 },
];

export const DEFAULT_JUSTIFICATION =
  "Aligns with CapEx planning cycle and regulatory disclosure timelines.";

export function computeVulnerabilityModifier(
  resilience: { floodDefenses: ResilienceLevel; coolingCapacity: ResilienceLevel; structuralRating: ResilienceLevel; emergencyProtocol: ResilienceLevel }
): "LOW" | "MEDIUM" | "HIGH" {
  const levels: ResilienceLevel[] = [
    resilience.floodDefenses,
    resilience.coolingCapacity,
    resilience.structuralRating,
    resilience.emergencyProtocol,
  ];
  const highCount = levels.filter((l) => l === "HIGH").length;
  const noneCount = levels.filter((l) => l === "NONE").length;
  const lowCount = levels.filter((l) => l === "LOW").length;

  if (highCount >= 3) return "LOW";
  if (noneCount > 0 || lowCount >= 2) return "HIGH";
  return "MEDIUM";
}

export const TRANSITION_RISK_CATEGORY_LABELS: Record<TransitionRiskCategory, string> = {
  POLICY: "Policy & Legal",
  TECHNOLOGY: "Technology",
  MARKET: "Market",
  LEGAL: "Legal",
};

export const TRANSITION_RISK_CATEGORY_COLORS: Record<TransitionRiskCategory, { bg: string; text: string; border: string }> = {
  POLICY: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
  TECHNOLOGY: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  MARKET: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  LEGAL: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
};

export const TRANSITION_RISK_ZONE_LABELS: Record<string, string> = {
  MATERIAL: "Risks Material to the Company",
  RECOMMENDED: "Recommended Risks",
  LIBRARY: "Risk Library",
};

// ── Screen 3: Likelihood / Severity / Risk Matrix ──

export const LIKELIHOOD_OPTIONS: { value: Likelihood; label: string }[] = [
  { value: "RARE", label: "Rare" },
  { value: "UNLIKELY", label: "Unlikely" },
  { value: "POSSIBLE", label: "Possible" },
  { value: "LIKELY", label: "Likely" },
  { value: "ALMOST_CERTAIN", label: "Almost Certain" },
];

export const LIKELIHOOD_COLORS: Record<Likelihood, { bg: string; text: string }> = {
  RARE: { bg: "bg-green-100", text: "text-green-700" },
  UNLIKELY: { bg: "bg-emerald-100", text: "text-emerald-700" },
  POSSIBLE: { bg: "bg-amber-100", text: "text-amber-700" },
  LIKELY: { bg: "bg-orange-100", text: "text-orange-700" },
  ALMOST_CERTAIN: { bg: "bg-red-100", text: "text-red-700" },
};

export const SEVERITY_OPTIONS: { value: Severity; label: string }[] = [
  { value: "INSIGNIFICANT", label: "Insignificant" },
  { value: "MINOR", label: "Minor" },
  { value: "MODERATE", label: "Moderate" },
  { value: "MAJOR", label: "Major" },
  { value: "SEVERE", label: "Severe" },
];

export const SEVERITY_COLORS: Record<Severity, { bg: string; text: string }> = {
  INSIGNIFICANT: { bg: "bg-green-100", text: "text-green-700" },
  MINOR: { bg: "bg-blue-100", text: "text-blue-700" },
  MODERATE: { bg: "bg-amber-100", text: "text-amber-700" },
  MAJOR: { bg: "bg-orange-100", text: "text-orange-700" },
  SEVERE: { bg: "bg-red-100", text: "text-red-700" },
};

export function getTimeHorizonLabel(key: TimeHorizonLabel, horizons?: { label: string; minYears: number; maxYears: number }[]): string {
  if (!horizons || horizons.length === 0) {
    const defaults: Record<TimeHorizonLabel, string> = {
      SHORT: "Short-term",
      MEDIUM: "Medium-term",
      LONG: "Long-term",
    };
    return defaults[key];
  }
  const idx = key === "SHORT" ? 0 : key === "MEDIUM" ? 1 : 2;
  return horizons[idx]?.label || { SHORT: "Short-term", MEDIUM: "Medium-term", LONG: "Long-term" }[key];
}

export function getTimeHorizonYears(key: TimeHorizonLabel, horizons?: { label: string; minYears: number; maxYears: number }[]): string {
  const baseYear = new Date().getFullYear();
  if (!horizons || horizons.length === 0) {
    const defaults: Record<TimeHorizonLabel, { min: number; max: number }> = {
      SHORT: { min: 0, max: 3 },
      MEDIUM: { min: 3, max: 10 },
      LONG: { min: 10, max: 30 },
    };
    const d = defaults[key];
    return `${baseYear + d.min}–${baseYear + d.max}`;
  }
  const idx = key === "SHORT" ? 0 : key === "MEDIUM" ? 1 : 2;
  const h = horizons[idx];
  if (!h) return "";
  return `${baseYear + h.minYears}–${baseYear + h.maxYears}`;
}

export const RISK_LEVEL_COLORS: Record<RiskLevel, { bg: string; text: string; label: string }> = {
  LOW: { bg: "bg-green-100", text: "text-green-700", label: "Low" },
  MEDIUM: { bg: "bg-amber-100", text: "text-amber-700", label: "Medium" },
  HIGH: { bg: "bg-orange-100", text: "text-orange-700", label: "High" },
  VERY_HIGH: { bg: "bg-red-100", text: "text-red-700", label: "Very High" },
};

const RISK_MATRIX: Record<Likelihood, Record<Severity, RiskLevel>> = {
  RARE: {
    INSIGNIFICANT: "LOW",
    MINOR: "LOW",
    MODERATE: "LOW",
    MAJOR: "MEDIUM",
    SEVERE: "MEDIUM",
  },
  UNLIKELY: {
    INSIGNIFICANT: "LOW",
    MINOR: "LOW",
    MODERATE: "MEDIUM",
    MAJOR: "MEDIUM",
    SEVERE: "HIGH",
  },
  POSSIBLE: {
    INSIGNIFICANT: "LOW",
    MINOR: "MEDIUM",
    MODERATE: "MEDIUM",
    MAJOR: "HIGH",
    SEVERE: "VERY_HIGH",
  },
  LIKELY: {
    INSIGNIFICANT: "MEDIUM",
    MINOR: "MEDIUM",
    MODERATE: "HIGH",
    MAJOR: "HIGH",
    SEVERE: "VERY_HIGH",
  },
  ALMOST_CERTAIN: {
    INSIGNIFICANT: "MEDIUM",
    MINOR: "HIGH",
    MODERATE: "HIGH",
    MAJOR: "VERY_HIGH",
    SEVERE: "VERY_HIGH",
  },
};

export function computeRiskLevel(likelihood: Likelihood, severity: Severity): RiskLevel {
  return RISK_MATRIX[likelihood][severity];
}

export function computeRiskScore(likelihood: Likelihood, severity: Severity): number {
  const lkScore: Record<Likelihood, number> = { RARE: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, ALMOST_CERTAIN: 5 };
  const svScore: Record<Severity, number> = { INSIGNIFICANT: 1, MINOR: 2, MODERATE: 3, MAJOR: 4, SEVERE: 5 };
  return lkScore[likelihood] * svScore[severity];
}

export type AutoFillSuggestion = {
  impactExact: number;
  impactMin: number;
  impactMax: number;
  probabilityExact: number;
  probabilityMin: number;
  probabilityMax: number;
};

const AUTOFILL_MATRIX: Record<Likelihood, Record<Severity, AutoFillSuggestion>> = {
  RARE: {
    INSIGNIFICANT: { impactExact: 10000, impactMin: 5000, impactMax: 15000, probabilityExact: 5, probabilityMin: 2, probabilityMax: 10 },
    MINOR: { impactExact: 25000, impactMin: 10000, impactMax: 50000, probabilityExact: 5, probabilityMin: 2, probabilityMax: 10 },
    MODERATE: { impactExact: 75000, impactMin: 25000, impactMax: 150000, probabilityExact: 5, probabilityMin: 2, probabilityMax: 10 },
    MAJOR: { impactExact: 200000, impactMin: 75000, impactMax: 400000, probabilityExact: 5, probabilityMin: 2, probabilityMax: 10 },
    SEVERE: { impactExact: 500000, impactMin: 200000, impactMax: 1000000, probabilityExact: 5, probabilityMin: 2, probabilityMax: 10 },
  },
  UNLIKELY: {
    INSIGNIFICANT: { impactExact: 15000, impactMin: 5000, impactMax: 30000, probabilityExact: 15, probabilityMin: 5, probabilityMax: 25 },
    MINOR: { impactExact: 50000, impactMin: 20000, impactMax: 100000, probabilityExact: 15, probabilityMin: 5, probabilityMax: 25 },
    MODERATE: { impactExact: 150000, impactMin: 50000, impactMax: 300000, probabilityExact: 15, probabilityMin: 5, probabilityMax: 25 },
    MAJOR: { impactExact: 400000, impactMin: 150000, impactMax: 800000, probabilityExact: 15, probabilityMin: 5, probabilityMax: 25 },
    SEVERE: { impactExact: 1000000, impactMin: 400000, impactMax: 2000000, probabilityExact: 15, probabilityMin: 5, probabilityMax: 25 },
  },
  POSSIBLE: {
    INSIGNIFICANT: { impactExact: 25000, impactMin: 10000, impactMax: 50000, probabilityExact: 35, probabilityMin: 15, probabilityMax: 50 },
    MINOR: { impactExact: 100000, impactMin: 40000, impactMax: 200000, probabilityExact: 35, probabilityMin: 15, probabilityMax: 50 },
    MODERATE: { impactExact: 300000, impactMin: 100000, impactMax: 600000, probabilityExact: 35, probabilityMin: 15, probabilityMax: 50 },
    MAJOR: { impactExact: 750000, impactMin: 300000, impactMax: 1500000, probabilityExact: 35, probabilityMin: 15, probabilityMax: 50 },
    SEVERE: { impactExact: 2000000, impactMin: 750000, impactMax: 4000000, probabilityExact: 35, probabilityMin: 15, probabilityMax: 50 },
  },
  LIKELY: {
    INSIGNIFICANT: { impactExact: 40000, impactMin: 15000, impactMax: 80000, probabilityExact: 60, probabilityMin: 40, probabilityMax: 75 },
    MINOR: { impactExact: 150000, impactMin: 60000, impactMax: 300000, probabilityExact: 60, probabilityMin: 40, probabilityMax: 75 },
    MODERATE: { impactExact: 500000, impactMin: 200000, impactMax: 1000000, probabilityExact: 60, probabilityMin: 40, probabilityMax: 75 },
    MAJOR: { impactExact: 1200000, impactMin: 500000, impactMax: 2500000, probabilityExact: 60, probabilityMin: 40, probabilityMax: 75 },
    SEVERE: { impactExact: 3000000, impactMin: 1200000, impactMax: 6000000, probabilityExact: 60, probabilityMin: 40, probabilityMax: 75 },
  },
  ALMOST_CERTAIN: {
    INSIGNIFICANT: { impactExact: 60000, impactMin: 25000, impactMax: 120000, probabilityExact: 85, probabilityMin: 70, probabilityMax: 95 },
    MINOR: { impactExact: 250000, impactMin: 100000, impactMax: 500000, probabilityExact: 85, probabilityMin: 70, probabilityMax: 95 },
    MODERATE: { impactExact: 800000, impactMin: 300000, impactMax: 1600000, probabilityExact: 85, probabilityMin: 70, probabilityMax: 95 },
    MAJOR: { impactExact: 2000000, impactMin: 800000, impactMax: 4000000, probabilityExact: 85, probabilityMin: 70, probabilityMax: 95 },
    SEVERE: { impactExact: 5000000, impactMin: 2000000, impactMax: 10000000, probabilityExact: 85, probabilityMin: 70, probabilityMax: 95 },
  },
};

export function autoFillFromMatrix(likelihood: Likelihood, severity: Severity): AutoFillSuggestion {
  return AUTOFILL_MATRIX[likelihood][severity];
}

export function computeExpectedImpact(
  horizon: TimeHorizonQuantification
): { min: number; max: number } | null {
  const hasImpact = horizon.exactAmount !== "" || horizon.minAmount !== "" || horizon.maxAmount !== "";
  const hasProb = horizon.probabilityExact !== "" || horizon.probabilityMin !== "" || horizon.probabilityMax !== "";
  if (!hasImpact || !hasProb) return null;

  if (horizon.impactMode === "EXACT") {
    const val = Number(horizon.exactAmount || 0);
    const prob = horizon.probabilityMode === "EXACT"
      ? Number(horizon.probabilityExact || 0) / 100
      : (Number(horizon.probabilityMin || 0) + Number(horizon.probabilityMax || 0)) / 200;
    const ev = val * prob;
    return { min: ev, max: ev };
  }

  const lo = Number(horizon.minAmount || 0);
  const hi = Number(horizon.maxAmount || 0);
  const probLo = Number(horizon.probabilityMin || 0) / 100;
  const probHi = Number(horizon.probabilityMax || 0) / 100;
  return { min: lo * probLo, max: hi * probHi };
}

export const EMPTY_HORIZON: TimeHorizonQuantification = {
  likelihood: "",
  severity: "",
  impactMode: "EXACT",
  exactAmount: "",
  minAmount: "",
  maxAmount: "",
  probabilityMode: "EXACT",
  probabilityExact: "",
  probabilityMin: "",
  probabilityMax: "",
  notes: "",
};

export const TRANSITION_RISK_LIBRARY: TransitionRiskDef[] = [
  // ── Policy ──
  {
    id: "POL-01",
    name: "Increased pricing of GHG emissions",
    category: "POLICY",
    description: "Carbon taxes, emissions trading schemes, or levies that directly increase the cost of emitting greenhouse gases across operations and supply chain.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM", "DOWNSTREAM"],
    source: "NGFS / TCFD",
  },
  {
    id: "POL-02",
    name: "Mandatory climate-related financial disclosures",
    category: "POLICY",
    description: "Regulators requiring TCFD/ISSB-aligned disclosure of climate risks and opportunities, impacting reporting costs and data infrastructure.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "ISSB / SEC",
  },
  {
    id: "POL-03",
    name: "Transition to low-carbon energy sources",
    category: "POLICY",
    description: "Government mandates or incentives requiring a shift from fossil fuels to renewable energy in operations and procurement.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"],
    source: "NGFS",
  },
  {
    id: "POL-04",
    name: "Fuel efficiency standards for vehicles",
    category: "POLICY",
    description: "Tightening fuel economy or zero-emission vehicle mandates affecting fleet and logistics costs.",
    applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"],
    source: "IEA / NGFS",
  },
  {
    id: "POL-05",
    name: "Embodied carbon regulations in construction",
    category: "POLICY",
    description: "Limits on the carbon intensity of building materials (steel, cement) affecting capital expenditure and supply chain.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"],
    source: "RMI / NGFS",
  },
  {
    id: "POL-06",
    name: "Ban on single-use plastics / packaging mandates",
    category: "POLICY",
    description: "Regulatory restrictions on packaging materials driving redesign costs across downstream product delivery.",
    applicableTo: ["DOWNSTREAM"],
    source: "UNEP",
  },

  // ── Technology ──
  {
    id: "TEC-01",
    name: "Cost decline in renewable energy technologies",
    category: "TECHNOLOGY",
    description: "Rapidly falling solar, wind, and battery costs disrupting fossil fuel economics and creating switching opportunities.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "IRENA / NGFS",
  },
  {
    id: "TEC-02",
    name: "Green hydrogen emergence",
    category: "TECHNOLOGY",
    description: "Hydrogen becoming cost-competitive for industrial processes, transport, and energy storage, displacing natural gas.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"],
    source: "IEA",
  },
  {
    id: "TEC-03",
    name: "Carbon capture, utilization and storage (CCUS)",
    category: "TECHNOLOGY",
    description: "Mature CCUS technology enabling continued operation of high-emission assets with reduced climate impact.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "NGFS",
  },
  {
    id: "TEC-04",
    name: "Electrification of transport fleet",
    category: "TECHNOLOGY",
    description: "EV technology reaching cost parity with ICE vehicles, disrupting fleet economics and fuel procurement.",
    applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"],
    source: "BloombergNEF",
  },
  {
    id: "TEC-05",
    name: "Alternative materials and circular design",
    category: "TECHNOLOGY",
    description: "Low-carbon material substitutes (bioplastics, green steel) and design-for-recycling reducing embodied emissions.",
    applicableTo: ["UPSTREAM", "DOWNSTREAM"],
    source: "Ellen MacArthur Foundation",
  },
  {
    id: "TEC-06",
    name: "Energy efficiency tech adoption",
    category: "TECHNOLOGY",
    description: "Smart building systems, IoT monitoring, and AI-driven optimization reducing energy intensity across operations.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "IEA",
  },

  // ── Market ──
  {
    id: "MKT-01",
    name: "Shifting consumer preferences toward sustainable products",
    category: "MARKET",
    description: "Growing demand for low-carbon, ethically sourced, and transparently labeled products reshaping market share dynamics.",
    applicableTo: ["DOWNSTREAM"],
    source: "McKinsey / NGFS",
  },
  {
    id: "MKT-02",
    name: "Volatility in fossil fuel and energy prices",
    category: "MARKET",
    description: "Price instability in oil, gas, and electricity markets driven by geopolitical events and energy transition uncertainty.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"],
    source: "IEA",
  },
  {
    id: "MKT-03",
    name: "Stranded asset risk for fossil-fuel infrastructure",
    category: "MARKET",
    description: "Premature write-down of coal, oil, and gas assets as demand peaks and policy tightens.",
    applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"],
    source: "Carbon Tracker",
  },
  {
    id: "MKT-04",
    name: "Rising cost of climate-related insurance",
    category: "MARKET",
    description: "Escalating premiums and reduced coverage for assets exposed to physical climate hazards.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "Swiss Re",
  },
  {
    id: "MKT-05",
    name: "Supply chain disruption from climate events",
    category: "MARKET",
    description: "Extreme weather disrupting logistics, raw material availability, and supplier continuity.",
    applicableTo: ["UPSTREAM", "DOWNSTREAM"],
    source: "WEF",
  },
  {
    id: "MKT-06",
    name: "Green premium / brown discount on products",
    category: "MARKET",
    description: "Price differentiation emerging between high-carbon and low-carbon products as buyers factor in emissions.",
    applicableTo: ["DOWNSTREAM"],
    source: "BCG / NGFS",
  },

  // ── Legal ──
  {
    id: "LEG-01",
    name: "Climate litigation against corporates",
    category: "LEGAL",
    description: "Lawsuits alleging failure to mitigate or disclose climate risks, seeking damages or injunctions.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "Grantham Research Institute",
  },
  {
    id: "LEG-02",
    name: "Supply chain due diligence legislation",
    category: "LEGAL",
    description: "Laws requiring companies to monitor and report on environmental and human rights impacts across supply chains.",
    applicableTo: ["UPSTREAM"],
    source: "EU CSDDD",
  },
  {
    id: "LEG-03",
    name: "Greenwashing enforcement actions",
    category: "LEGAL",
    description: "Regulatory crackdowns on misleading environmental claims, leading to fines and reputational damage.",
    applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"],
    source: "FTC / EU Green Claims Directive",
  },
  {
    id: "LEG-04",
    name: "Director liability for climate risk oversight",
    category: "LEGAL",
    description: "Emerging fiduciary duty standards requiring boards to actively manage and disclose climate risks.",
    applicableTo: ["DIRECT_OPERATIONS"],
    source: "TCFD / ISSB",
  },
];

// ── Screen 4: Physical Risk Outputs & Resilience ──

export const PERIL_FINANCIAL_LABELS: Record<HazardType, { label: string; color: string }> = {
  COASTAL_FLOODING: { label: "Coastal Inundation", color: "#2563EB" },
  RIVERINE_FLOODING: { label: "Riverine Flooding", color: "#0EA5E9" },
  URBAN_FLOOD: { label: "Urban Flood", color: "#06B6D4" },
  BUSHFIRE: { label: "Bushfire", color: "#DC2626" },
  EXTREME_HEAT: { label: "Extreme Heat", color: "#EA580C" },
  SEA_LEVEL_RISE: { label: "Sea Level Rise", color: "#7C3AED" },
  DROUGHT: { label: "Drought", color: "#D97706" },
};

export const EXPOSURE_LEVELS: { value: ExposureLevel; label: string; color: string }[] = [
  { value: "LOW", label: "Low Exposure", color: "#10B981" },
  { value: "MEDIUM", label: "Medium Exposure", color: "#F59E0B" },
  { value: "HIGH", label: "High Exposure", color: "#EF4444" },
];

export const VULNERABILITY_LEVELS_ORDERED: { value: "LOW" | "MEDIUM" | "HIGH"; label: string; color: string }[] = [
  { value: "LOW", label: "Low Vulnerability", color: "#10B981" },
  { value: "MEDIUM", label: "Medium Vulnerability", color: "#F59E0B" },
  { value: "HIGH", label: "High Vulnerability", color: "#EF4444" },
];

export const EMPTY_PHYSICAL_RISK_OUTPUT = {
  totalAssetValue: 0,
  perilImpacts: [] as { hazardType: HazardType; financialImpact: number; assetCount: number }[],
  totalClimateImpact: 0,
  capexAdaptationGap: 0,
  adjustedValue: 0,
  vulnerabilityMatrix: {
    LOW: { LOW: 0, MEDIUM: 0, HIGH: 0 } as Record<"LOW" | "MEDIUM" | "HIGH", number>,
    MEDIUM: { LOW: 0, MEDIUM: 0, HIGH: 0 } as Record<"LOW" | "MEDIUM" | "HIGH", number>,
    HIGH: { LOW: 0, MEDIUM: 0, HIGH: 0 } as Record<"LOW" | "MEDIUM" | "HIGH", number>,
  },
};

export const DEFAULT_BASE_HAZARD_IMPACT = 250000;
export const DEFAULT_ASSET_VALUE = 250000;

export const EMPTY_RESILIENCE_EVALUATION = {
  resourceFlexibility: "",
  diversificationOptions: "",
  capitalReallocation: "",
  overallReadiness: "",
};

// ── Screen 5: Opportunity Sandbox ──

export const OPPORTUNITY_CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  PRODUCTS_SERVICES: "Products & Services",
  ENERGY_SOURCE: "Energy Source",
  RESOURCE_EFFICIENCY: "Resource Efficiency",
  MARKETS: "Markets",
};

export const OPPORTUNITY_CATEGORY_COLORS: Record<OpportunityCategory, { bg: string; text: string; border: string }> = {
  PRODUCTS_SERVICES: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  ENERGY_SOURCE: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  RESOURCE_EFFICIENCY: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  MARKETS: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
};

export const OPPORTUNITY_LIBRARY: OpportunityDef[] = [
  // ── Products & Services ──
  {
    id: "OPS-01",
    name: "Low-carbon product line",
    category: "PRODUCTS_SERVICES",
    description: "Develop and market products with significantly lower lifecycle carbon intensity, capturing green premium demand.",
    mitigatesRiskCategories: ["MARKET", "POLICY"],
    source: "McKinsey / NGFS",
  },
  {
    id: "OPS-02",
    name: "Climate advisory & consulting services",
    category: "PRODUCTS_SERVICES",
    description: "Offer climate risk assessment, TCFD reporting, and transition planning services to other organisations.",
    mitigatesRiskCategories: ["POLICY", "LEGAL"],
    source: "TCFD",
  },
  {
    id: "OPS-03",
    name: "Circular economy service offerings",
    category: "PRODUCTS_SERVICES",
    description: "Product-as-a-service, take-back schemes, and remanufacturing models that reduce material intensity.",
    mitigatesRiskCategories: ["POLICY", "MARKET"],
    source: "Ellen MacArthur Foundation",
  },
  {
    id: "OPS-04",
    name: "Carbon-neutral logistics offering",
    category: "PRODUCTS_SERVICES",
    description: "Premium logistics service using EV fleet, optimised routing, and verified carbon offsets.",
    mitigatesRiskCategories: ["POLICY", "TECHNOLOGY"],
    source: "BloombergNEF",
  },

  // ── Energy Source ──
  {
    id: "ENG-01",
    name: "On-site renewable energy generation",
    category: "ENERGY_SOURCE",
    description: "Install solar PV, wind, or battery storage to reduce grid dependence and hedge against energy price volatility.",
    mitigatesRiskCategories: ["POLICY", "MARKET", "TECHNOLOGY"],
    source: "IRENA",
  },
  {
    id: "ENG-02",
    name: "Power Purchase Agreement (PPA) portfolio",
    category: "ENERGY_SOURCE",
    description: "Lock in long-term renewable energy PPAs to stabilise energy costs and reduce Scope 2 emissions.",
    mitigatesRiskCategories: ["MARKET", "POLICY"],
    source: "BloombergNEF",
  },
  {
    id: "ENG-03",
    name: "Green hydrogen integration",
    category: "ENERGY_SOURCE",
    description: "Transition industrial heating and heavy transport to green hydrogen where electrification is impractical.",
    mitigatesRiskCategories: ["POLICY", "TECHNOLOGY"],
    source: "IEA",
  },
  {
    id: "ENG-04",
    name: "Battery storage & demand response",
    category: "ENERGY_SOURCE",
    description: "Deploy battery storage and participate in demand response markets to monetise energy flexibility.",
    mitigatesRiskCategories: ["MARKET", "TECHNOLOGY"],
    source: "BloombergNEF",
  },

  // ── Resource Efficiency ──
  {
    id: "RES-01",
    name: "Water recycling & process optimisation",
    category: "RESOURCE_EFFICIENCY",
    description: "Implement closed-loop water systems and process improvements to reduce freshwater extraction and wastewater.",
    mitigatesRiskCategories: ["POLICY", "MARKET"],
    source: "CDP",
  },
  {
    id: "RES-02",
    name: "Waste-to-value streams",
    category: "RESOURCE_EFFICIENCY",
    description: "Convert manufacturing waste into revenue-generating by-products (e.g. slag for construction, organic waste for biogas).",
    mitigatesRiskCategories: ["POLICY", "MARKET"],
    source: "Ellen MacArthur Foundation",
  },
  {
    id: "RES-03",
    name: "Energy efficiency retrofit programme",
    category: "RESOURCE_EFFICIENCY",
    description: "Systematic building envelope upgrades, HVAC modernisation, and LED lighting to reduce energy intensity 20–40%.",
    mitigatesRiskCategories: ["POLICY", "MARKET", "TECHNOLOGY"],
    source: "IEA",
  },
  {
    id: "RES-04",
    name: "Sustainable packaging redesign",
    category: "RESOURCE_EFFICIENCY",
    description: "Transition to mono-material, recyclable, or compostable packaging to meet upcoming packaging mandates.",
    mitigatesRiskCategories: ["POLICY", "LEGAL"],
    source: "UNEP",
  },

  // ── Markets ──
  {
    id: "MKT-01",
    name: "Green bond / sustainability-linked financing",
    category: "MARKETS",
    description: "Access lower-cost capital through green bonds, sustainability-linked loans, or climate-focused investor engagement.",
    mitigatesRiskCategories: ["MARKET", "POLICY"],
    source: "ICMA",
  },
  {
    id: "MKT-02",
    name: "Carbon credit generation & trading",
    category: "MARKETS",
    description: "Generate verified carbon credits through nature-based solutions or technology removal, creating a new revenue stream.",
    mitigatesRiskCategories: ["POLICY", "MARKET"],
    source: "Verra / Gold Standard",
  },
  {
    id: "MKT-03",
    name: "Emerging market expansion for climate solutions",
    category: "MARKETS",
    description: "Enter high-growth markets where climate adaptation and mitigation infrastructure demand is accelerating.",
    mitigatesRiskCategories: ["MARKET"],
    source: "IEA",
  },
  {
    id: "MKT-04",
    name: "Strategic M&A for climate tech capabilities",
    category: "MARKETS",
    description: "Acquire or partner with climate tech startups to accelerate capability development and market positioning.",
    mitigatesRiskCategories: ["TECHNOLOGY", "MARKET"],
    source: "BCG",
  },
];

// ── Screen 7: Value Roadmap Dashboard ──

export const DEFAULT_PROJECTION_START_YEAR = 2025;

export const DEFAULT_PROJECTION_YEARS = 10;

export const CATEGORY_CHART_COLORS: Record<OpportunityCategory, string> = {
  PRODUCTS_SERVICES: "#3B82F6",
  ENERGY_SOURCE: "#10B981",
  RESOURCE_EFFICIENCY: "#F59E0B",
  MARKETS: "#8B5CF6",
};

export const CORPORATE_KPI_CATALOG: CorporateKPI[] = [
  {
    id: "KPI-01",
    name: "Scope 1+2 GHG Emissions (tCO₂e)",
    unit: "tCO₂e",
    targetYear: 2030,
    baselineValue: 50000,
    targetValue: 25000,
  },
  {
    id: "KPI-02",
    name: "Renewable Energy Share (%)",
    unit: "%",
    targetYear: 2030,
    baselineValue: 20,
    targetValue: 80,
  },
  {
    id: "KPI-03",
    name: "Energy Intensity (kWh/unit)",
    unit: "kWh/unit",
    targetYear: 2030,
    baselineValue: 120,
    targetValue: 70,
  },
  {
    id: "KPI-04",
    name: "Water Consumption (m³)",
    unit: "m³",
    targetYear: 2030,
    baselineValue: 500000,
    targetValue: 300000,
  },
  {
    id: "KPI-05",
    name: "Waste Diverted from Landfill (%)",
    unit: "%",
    targetYear: 2030,
    baselineValue: 40,
    targetValue: 90,
  },
  {
    id: "KPI-06",
    name: "Fleet Electrification (%)",
    unit: "%",
    targetYear: 2030,
    baselineValue: 5,
    targetValue: 60,
  },
];

// ── Screen 6: Financial Modeler ──

export const PHASE_LABELS: Record<"short" | "medium" | "long", string> = {
  short: "Short-term (1–3 yr)",
  medium: "Medium-term (3–7 yr)",
  long: "Long-term (7–15 yr)",
};

export const PHASE_COLORS: Record<"short" | "medium" | "long", { bg: string; text: string; accent: string }> = {
  short: { bg: "bg-blue-50", text: "text-blue-700", accent: "#3B82F6" },
  medium: { bg: "bg-amber-50", text: "text-amber-700", accent: "#F59E0B" },
  long: { bg: "bg-purple-50", text: "text-purple-700", accent: "#8B5CF6" },
};

export const EMPTY_PHASE_FINANCIALS = { opexSavings: 0, newRevenue: 0 };

export function buildDefaultFinancialModelerRows(mappedOpps: { opportunityId: string; opportunityName: string; category: OpportunityCategory }[]): FinancialModelerRow[] {
  return mappedOpps.map((m) => ({
    opportunityId: m.opportunityId,
    opportunityName: m.opportunityName,
    category: m.category,
    implementationCapex: 0,
    short: { ...EMPTY_PHASE_FINANCIALS },
    medium: { ...EMPTY_PHASE_FINANCIALS },
    long: { ...EMPTY_PHASE_FINANCIALS },
  }));
}

// ── Screen 8: ERM Integration & Risk Matrix View ──

export const ERM_5x5_LIKELIHOOD_LABELS: { value: ERMMatrixLikelihood; label: string; row: number }[] = [
  { value: "ALMOST_CERTAIN", label: "Almost Certain", row: 0 },
  { value: "LIKELY", label: "Likely", row: 1 },
  { value: "POSSIBLE", label: "Possible", row: 2 },
  { value: "UNLIKELY", label: "Unlikely", row: 3 },
  { value: "IMPOSSIBLE", label: "Impossible", row: 4 },
];

export const ERM_5x5_SEVERITY_LABELS: { value: ERMMatrixSeverity; label: string; col: number }[] = [
  { value: "INSIGNIFICANT", label: "Insignificant", col: 0 },
  { value: "MINOR", label: "Minor", col: 1 },
  { value: "MODERATE", label: "Moderate", col: 2 },
  { value: "MAJOR", label: "Major", col: 3 },
  { value: "CATASTROPHIC", label: "Catastrophic", col: 4 },
];

export const ERM_HEAT_MAP_COLORS: Record<string, string> = {
  "0-0": "bg-green-100 border-green-200",
  "0-1": "bg-green-100 border-green-200",
  "0-2": "bg-yellow-100 border-yellow-200",
  "0-3": "bg-orange-100 border-orange-200",
  "0-4": "bg-red-100 border-red-200",
  "1-0": "bg-green-100 border-green-200",
  "1-1": "bg-yellow-100 border-yellow-200",
  "1-2": "bg-orange-100 border-orange-200",
  "1-3": "bg-red-100 border-red-200",
  "1-4": "bg-red-200 border-red-300",
  "2-0": "bg-yellow-100 border-yellow-200",
  "2-1": "bg-orange-100 border-orange-200",
  "2-2": "bg-orange-100 border-orange-200",
  "2-3": "bg-red-100 border-red-200",
  "2-4": "bg-red-200 border-red-300",
  "3-0": "bg-yellow-100 border-yellow-200",
  "3-1": "bg-orange-100 border-orange-200",
  "3-2": "bg-red-100 border-red-200",
  "3-3": "bg-red-200 border-red-300",
  "3-4": "bg-red-300 border-red-400",
  "4-0": "bg-orange-100 border-orange-200",
  "4-1": "bg-red-100 border-red-200",
  "4-2": "bg-red-200 border-red-300",
  "4-3": "bg-red-300 border-red-400",
  "4-4": "bg-red-400 border-red-500",
};

export const ERM_BADGE_COLORS: Record<string, { bg: string; text: string }> = {
  TRANSITION: { bg: "bg-blue-600", text: "text-white" },
  PHYSICAL: { bg: "bg-amber-600", text: "text-white" },
};

export const ERM_CORPORATE_CATEGORY_LABELS: Record<ERMCorporateCategory, string> = {
  CREDIT_RISK: "Credit Risk",
  LIQUIDITY_RISK: "Liquidity Risk",
  OPERATIONAL_RISK: "Operational Risk",
  STRATEGIC_RISK: "Strategic Risk",
  COMPLIANCE_RISK: "Compliance / Regulatory Risk",
  REPUTATIONAL_RISK: "Reputational Risk",
  MARKET_RISK: "Market Risk",
  ENVIRONMENTAL_RISK: "Environmental Risk",
};

export const ERM_CORPORATE_CATEGORY_OPTIONS = Object.entries(ERM_CORPORATE_CATEGORY_LABELS).map(([value, label]) => ({ value: value as ERMCorporateCategory, label }));

export const ERM_REVIEW_CYCLE_OPTIONS = [
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "SEMI_ANNUAL", label: "Semi-Annual" },
  { value: "ANNUAL", label: "Annual" },
  { value: "BIENNIAL", label: "Biennial" },
];

// ── Screen 9: Scenario Analysis Executive Summary ──

export const EXEC_SUMMARY_SCENARIO_MATRIX: {
  scenarioId: NGFSScenarioId;
  macroImpact: string;
  transitionRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
  physicalRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
}[] = [
  {
    scenarioId: "NGFS_NET_ZERO_2050",
    macroImpact: "Orderly transition with moderate policy tightening. Green investment surge creates new markets while phased fossil fuel phase-out limits stranded assets. GDP impact minimal (-0.5% to +0.2%).",
    transitionRiskLevel: "MEDIUM",
    physicalRiskLevel: "LOW",
  },
  {
    scenarioId: "NGFS_DELAYED_TRANSITION",
    macroImpact: "Abrupt policy shift post-2030 causes sharp repricing. Carbon prices spike 3–5×, stranded asset risk elevated. GDP shock of -1% to -3% during transition period.",
    transitionRiskLevel: "VERY_HIGH",
    physicalRiskLevel: "MEDIUM",
  },
  {
    scenarioId: "NGFS_BELOW_2C",
    macroImpact: "Ambitious, early action. Highest near-term transition costs but lowest physical risk long-term. Strong green industrial policy. GDP impact: -1% near-term, +0.5% by 2050.",
    transitionRiskLevel: "HIGH",
    physicalRiskLevel: "LOW",
  },
  {
    scenarioId: "NGFS_CURRENT_POLICIES",
    macroImpact: "No additional action. Lowest transition cost near-term but severe physical damages by 2040+. GDP loss of -10% to -23% by 2100 from unmitigated warming.",
    transitionRiskLevel: "LOW",
    physicalRiskLevel: "VERY_HIGH",
  },
];

export const EXEC_SUMMARY_DEFAULT_ASSUMPTIONS: ScenarioAssumption[] = [
  {
    variable: "CARBON_PRICE",
    label: "Carbon Price ($/tCO₂e)",
    unit: "$/tCO₂e",
    values: {
      NGFS_NET_ZERO_2050: "50 → 250",
      NGFS_DELAYED_TRANSITION: "0 → 350 (post-2030 spike)",
      NGFS_BELOW_2C: "75 → 300",
      NGFS_NDCS: "25 → 80",
      NGFS_CURRENT_POLICIES: "10 → 25",
    },
    frameworkReference: "NGFS Phase IV Scenarios / World Bank Carbon Pricing Dashboard 2024",
  },
  {
    variable: "RENEWABLE_SHARE",
    label: "Renewable Energy Share (%)",
    unit: "%",
    values: {
      NGFS_NET_ZERO_2050: "30% → 85%",
      NGFS_DELAYED_TRANSITION: "30% → 70% (delayed to 2030)",
      NGFS_BELOW_2C: "30% → 90%",
      NGFS_NDCS: "30% → 55%",
      NGFS_CURRENT_POLICIES: "30% → 40%",
    },
    frameworkReference: "IEA World Energy Outlook 2024 / IRENA Renewable Energy Statistics 2024",
  },
  {
    variable: "EXTREME_WEATHER_FREQ",
    label: "Extreme Weather Frequency (× baseline)",
    unit: "× baseline",
    values: {
      NGFS_NET_ZERO_2050: "1.5× by 2050",
      NGFS_DELAYED_TRANSITION: "1.8× by 2050",
      NGFS_BELOW_2C: "1.3× by 2050",
      NGFS_NDCS: "2.2× by 2050",
      NGFS_CURRENT_POLICIES: "2.8× by 2050",
    },
    frameworkReference: "IPCC AR6 WG1 Chapter 11 / Swiss Re Institute Economics of Climate Change 2024",
  },
  {
    variable: "ENERGY_INTENSITY",
    label: "Energy Intensity Improvement (%/yr)",
    unit: "%/yr",
    values: {
      NGFS_NET_ZERO_2050: "3.5%",
      NGFS_DELAYED_TRANSITION: "1.5% → 4.0% (post-2030)",
      NGFS_BELOW_2C: "3.0%",
      NGFS_NDCS: "2.0%",
      NGFS_CURRENT_POLICIES: "1.2%",
    },
    frameworkReference: "IEA WEO 2024 / BloombergNEF Energy Transition Investment Trends 2024",
  },
  {
    variable: "STRANDED_ASSET_PCT",
    label: "Stranded Asset Risk (% of fossil fuel book)",
    unit: "%",
    values: {
      NGFS_NET_ZERO_2050: "20–40%",
      NGFS_DELAYED_TRANSITION: "40–60%",
      NGFS_BELOW_2C: "30–50%",
      NGFS_NDCS: "10–20%",
      NGFS_CURRENT_POLICIES: "5–10%",
    },
    frameworkReference: "Carbon Tracker Initiative / IEA Net Zero Roadmap 2024 Update",
  },
];

export const ASSUMPTION_VARIABLE_LABELS: Record<AssumptionVariable, string> = {
  CARBON_PRICE: "Carbon Price",
  RENEWABLE_SHARE: "Renewable Share",
  EXTREME_WEATHER_FREQ: "Extreme Weather",
  ENERGY_INTENSITY: "Energy Intensity",
  STRANDED_ASSET_PCT: "Stranded Assets",
};

// ── Screen 10: Climate Risks & Opportunities Summary ──

export const READINESS_STATUS_OPTIONS: { value: ReadinessStatus; label: string; color: string; bg: string }[] = [
  { value: "ACTIVE", label: "Active", color: "text-green-700", bg: "bg-green-100" },
  { value: "IN_PROGRESS", label: "In Progress", color: "text-blue-700", bg: "bg-blue-100" },
  { value: "PLANNING", label: "Planning", color: "text-amber-700", bg: "bg-amber-100" },
];

export const READINESS_STATUS_MAP: Record<ReadinessStatus, { label: string; color: string; bg: string }> = {
  ACTIVE: { label: "Active", color: "text-green-700", bg: "bg-green-100" },
  IN_PROGRESS: { label: "In Progress", color: "text-blue-700", bg: "bg-blue-100" },
  PLANNING: { label: "Planning", color: "text-amber-700", bg: "bg-amber-100" },
};

export const HEAT_LEVEL_OPTIONS: { value: HeatLevel; label: string; color: string; bg: string }[] = [
  { value: "CRITICAL", label: "Critical", color: "text-red-700", bg: "bg-red-100" },
  { value: "HIGH", label: "High", color: "text-orange-700", bg: "bg-orange-100" },
  { value: "MEDIUM", label: "Medium", color: "text-amber-700", bg: "bg-amber-100" },
  { value: "LOW", label: "Low", color: "text-green-700", bg: "bg-green-100" },
];

export const HEAT_LEVEL_MAP: Record<HeatLevel, { label: string; color: string; bg: string }> = {
  CRITICAL: { label: "Critical", color: "text-red-700", bg: "bg-red-100" },
  HIGH: { label: "High", color: "text-orange-700", bg: "bg-orange-100" },
  MEDIUM: { label: "Medium", color: "text-amber-700", bg: "bg-amber-100" },
  LOW: { label: "Low", color: "text-green-700", bg: "bg-green-100" },
};

export const FRAMEWORK_TAG_MAP: Record<string, string[]> = {
  "POL-01": ["ISSB S2 §22(a)", "TCFD Metrics 1a"],
  "POL-02": ["ISSB S2 §10(a)", "TCFD Strategy B1"],
  "POL-03": ["ISSB S2 §22(b)", "TCFD Strategy B2"],
  "POL-04": ["TCFD Strategy B3", "CDP C12.1"],
  "POL-05": ["ISSB S2 §27(a)", "TCFD Metrics 3a"],
  "TEC-01": ["TCFD Strategy C1", "SBTi CC3.1"],
  "TEC-02": ["ISSB S2 §22(c)", "TCFD Strategy C2"],
  "TEC-03": ["TCFD Strategy C3", "TCFD Metrics 3b"],
  "TEC-04": ["TCFD Strategy C4", "CDP C8.1"],
  "TEC-05": ["ISSB S2 §27(b)", "TCFD Strategy C5"],
  "MKT-01": ["ISSB S2 §22(d)", "TCFD Strategy D1"],
  "MKT-02": ["TCFD Strategy D2", "CDP C4.1"],
  "MKT-03": ["ISSB S2 §27(c)", "TCFD Metrics 4a"],
  "MKT-04": ["TCFD Strategy D3", "CDP C6.1"],
  "MKT-05": ["ISSB S2 §22(e)", "TCFD Strategy D4"],
  "LEG-01": ["ISSB S2 §22(f)", "TCFD Strategy E1"],
  "LEG-02": ["TCFD Strategy E2", "CDP C17.1"],
  "LEG-03": ["ISSB S2 §27(d)", "TCFD Strategy E3"],
  "LEG-04": ["TCFD Strategy E4", "CDP C17.2"],
  "LEG-05": ["ISSB S2 §22(g)", "TCFD Metrics 5a"],
};

export const PHYSICAL_RISK_FRAMEWORK_TAGS: Record<string, string[]> = {
  COASTAL_FLOODING: ["ISSB S2 §23(a)", "TCFD Metrics 2a", "IPCC AR6 WGI §11.4"],
  RIVERINE_FLOODING: ["ISSB S2 §23(b)", "TCFD Metrics 2b", "IPCC AR6 WGI §11.5"],
  URBAN_FLOOD: ["TCFD Metrics 2c", "CDP C2.1", "IPCC AR6 WGI §11.6"],
  BUSHFIRE: ["ISSB S2 §23(c)", "TCFD Metrics 2d", "IPCC AR6 WGI §11.7"],
  EXTREME_HEAT: ["TCFD Metrics 2e", "CDP C2.2", "IPCC AR6 WGI §11.8"],
  SEA_LEVEL_RISE: ["ISSB S2 §23(d)", "TCFD Metrics 2f", "IPCC AR6 WGI §11.9"],
};

export const HAZARD_CATEGORY_MAP: Record<string, "ACUTE" | "CHRONIC"> = {
  COASTAL_FLOODING: "ACUTE",
  RIVERINE_FLOODING: "ACUTE",
  URBAN_FLOOD: "ACUTE",
  BUSHFIRE: "ACUTE",
  EXTREME_HEAT: "CHRONIC",
  SEA_LEVEL_RISE: "CHRONIC",
};
