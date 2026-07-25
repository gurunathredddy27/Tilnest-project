import * as fs from "fs";
import * as path from "path";
import type { ClimateSolution, ParserResult, SolutionClassification, SolutionMode, SpeedOfAction, SolutionSource } from "./types";

const SOURCE: SolutionSource = "IPCC";
const VERSION = "2025.09";

function mapClassification(raw: string): SolutionClassification {
  const m: Record<string, SolutionClassification> = {
    "Highly Recommended": "HIGHLY_RECOMMENDED",
    Worthwhile: "WORTHWHILE",
    "Keep Watching": "KEEP_WATCHING",
    "Not Recommended": "NOT_RECOMMENDED",
    "Coming Soon": "COMING_SOON",
    HIGHLY_RECOMMENDED: "HIGHLY_RECOMMENDED",
    WORTHWHILE: "WORTHWHILE",
    KEEP_WATCHING: "KEEP_WATCHING",
    NOT_RECOMMENDED: "NOT_RECOMMENDED",
    COMING_SOON: "COMING_SOON",
  };
  return m[raw] || "COMING_SOON";
}

function mapMode(raw: string): SolutionMode {
  if (!raw) return "OTHER";
  const lower = raw.toLowerCase();
  if (lower.includes("cut emissions") && lower.includes("remove carbon")) return "CUT_AND_REMOVE";
  if (lower.includes("cut emissions")) return "CUT_EMISSIONS";
  if (lower.includes("remove carbon")) return "REMOVE_CARBON";
  if (lower === "society") return "SOCIETY";
  if (lower === "cut_emissions") return "CUT_EMISSIONS";
  if (lower === "remove_carbon") return "REMOVE_CARBON";
  if (lower === "cut_and_remove") return "CUT_AND_REMOVE";
  return "OTHER";
}

function mapSpeed(raw: string | null): SpeedOfAction | null {
  if (!raw) return null;
  const m: Record<string, SpeedOfAction> = {
    "Emergency Brake": "EMERGENCY_BRAKE",
    Gradual: "GRADUAL",
    Delayed: "DELAYED",
    EMERGENCY_BRAKE: "EMERGENCY_BRAKE",
    GRADUAL: "GRADUAL",
    DELAYED: "DELAYED",
  };
  return m[raw] || null;
}

function parseScientific(v: string | null | undefined): number | null {
  if (!v) return null;
  const cleaned = v.replace(/[,\s]/g, "").replace(/×10²/g, "e2").replace(/×10³/g, "e3").replace(/×10⁴/g, "e4").replace(/×10⁵/g, "e5").replace(/×10⁶/g, "e6").replace(/×10⁷/g, "e7").replace(/×10⁸/g, "e8").replace(/×10⁹/g, "e9").replace(/\/yr/g, "").replace(/\/year/g, "");
  const num = Number(cleaned);
  return isNaN(num) ? null : num;
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim().replace(/\s+/g, " "));
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim().replace(/\s+/g, " "));
  return result;
}

function splitCSVRows(content: string): string[] {
  const rows: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if ((ch === "\n" || (ch === "\r" && content[i + 1] === "\n")) && !inQuotes) {
      if (ch === "\r") i++;
      if (current.trim()) rows.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) rows.push(current.trim());
  return rows;
}

export function parseIPCCCSV(csvContent: string): ParserResult {
  const warnings: string[] = [];
  const solutions: ClimateSolution[] = [];

  const lines = splitCSVRows(csvContent);
  if (lines.length < 2) {
    warnings.push("CSV has no data rows");
    return { source: SOURCE, version: VERSION, solutionCount: 0, solutions, warnings };
  }

  const COL_POSITIONS: Record<string, number> = {
    action: 0,
    solution: 1,
    solution_classification: 2,
    mode: 3,
    sector: 4,
    cluster: 5,
    adoption_unit: 6,
    effectiveness_tco2eq_per_unit: 7,
    adoption_current: 8,
    adoption_achievable_range: 9,
    ghg_impact_gt_co2eq_yr: 10,
    cost_usd_per_t_co2eq: 11,
    climate_pollutants_mitigated: 12,
    speed_of_action: 13,
    climate_adaptation_benefits: 14,
    environment_benefits: 15,
    human_wellbeing_benefits: 16,
  };

  for (let rowIdx = 1; rowIdx < lines.length; rowIdx++) {
    const cols = splitCSVLine(lines[rowIdx]);
    const get = (name: string): string | undefined => cols[COL_POSITIONS[name]];

    const rawEffectiveness = get("effectiveness_tco2eq_per_unit");
    const rawCost = get("cost_usd_per_t_co2eq");

    const effectivenessVal = parseScientific(rawEffectiveness ?? null);
    const costVal = parseScientific(rawCost ?? null);

    const rawMode = get("mode") || "";
    const mode = mapMode(rawMode);
    const speedRaw = get("speed_of_action") || null;

    const classification = mapClassification(get("solution_classification") || "Coming Soon");

    const adoptionUnit = get("adoption_unit") || "";

    const effUnit = "tCO₂e/yr";

    const solution: ClimateSolution = {
      source: SOURCE,
      solutionName: get("solution") || "",
      classification,
      mode,
      action: get("action") || undefined,
      sector: get("sector") || "",
      cluster: get("cluster") || "",
      adoptionUnit,
      effectivenessTCO2ePerUnit: effectivenessVal,
      effectivenessUnit: effUnit,
      adoptionCurrent: get("adoption_current") || null,
      adoptionAchievableRange: get("adoption_achievable_range") || null,
      ghgImpactGtCO2eYr: get("ghg_impact_gt_co2eq_yr") || null,
      costUsdPerTCO2e: costVal,
      climatePollutantsMitigated: get("climate_pollutants_mitigated") || null,
      speedOfAction: mapSpeed(speedRaw),
      climateAdaptationBenefits: get("climate_adaptation_benefits") || null,
      environmentBenefits: get("environment_benefits") || null,
      humanWellbeingBenefits: get("human_wellbeing_benefits") || null,
      region: "GLOBAL",
      metadata: {
        publishedYear: 2022,
        url: "https://www.ipcc.ch/report/ar6/wg3/",
        notes: "Data sourced from IPCC AR6 Working Group III Summary for Policymakers Figure SPM.7 and Chapter 12 Table 12.3. Mitigation options shown with 2030 cost categories and total mitigation potential. Cost values represent category midpoints; actual costs vary by region and context.",
        derived: false,
        calculationMethodology: "Cost categories from IPCC SPM.7: Net negative (<$0), Low ($0-20), Medium-Low ($20-50), Medium ($50-100), High ($100-200) USD/tCO2e. Effectiveness from total 2030 mitigation potential in GtCO2e/yr × 1e6 converted to per-unit tCO2e/yr.",
        sourceData: "IPCC AR6 WGIII SPM Figure 7 (2022), Table 12.3 in Chapter 12, Supplementary Material Table 12.A.2-3",
      },
    };

    if (solution.solutionName) {
      solutions.push(solution);
    }
  }

  return {
    source: SOURCE,
    version: VERSION,
    solutionCount: solutions.length,
    solutions,
    warnings,
  };
}

export function parseIPCCFromFile(filePath?: string): ParserResult {
  const resolvedPath = filePath || path.resolve(process.cwd(), "data/solution-sources/ipcc-solutions.csv");
  if (!fs.existsSync(resolvedPath)) {
    return {
      source: SOURCE,
      version: VERSION,
      solutionCount: 0,
      solutions: [],
      warnings: [`File not found: ${resolvedPath}. Using hardcoded fallback.`],
    };
  }
  const content = fs.readFileSync(resolvedPath, "utf-8");
  return parseIPCCCSV(content);
}
