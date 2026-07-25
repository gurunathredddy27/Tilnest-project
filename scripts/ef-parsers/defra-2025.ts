/**
 * Parser for UK DEFRA Conversion Factors 2025.
 * Source: DESNZ — greenhouse-gas-reporting-conversion-factors-2025.xlsx
 *
 * 2025 workbook layout per sheet:
 *   Row 0: Title
 *   Row 1: Sheet name
 *   Row 2: "Index"
 *   Rows 3-~20: metadata / guidance text
 *   Header row: varies — col[0] is "Activity"
 *   Data rows below header
 *
 * Parses 10+ sheets into EmissionFactor documents.
 */
import { read, utils, type WorkBook, type Sheet } from "xlsx";
import { resolve } from "path";
import type {
  EFSource,
  EFCategory,
  EFScope,
  EFActivityType,
  EmissionFactor,
  ParserResult,
} from "./types";

const SOURCE: EFSource = "DEFRA_2025";
const VERSION = "2025";
const PUBLISHED_YEAR = 2025;
const CITED_URL =
  "https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2025";
const CITATION =
  "UK Department for Energy Security and Net Zero (DESNZ) — Greenhouse Gas Reporting: Conversion Factors 2025";

// ── Helpers ──────────────────────────────────────────────────
function num(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function str(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function safeSubcategory(s: string): string {
  return s.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase();
}

function ef(
  cat: EFCategory,
  sub: string,
  region: string,
  gas: string,
  value: number,
  unit: string,
  desc: string,
  sheet: string,
  extra?: Partial<EmissionFactor>
): EmissionFactor {
  return {
    source: SOURCE,
    version: VERSION,
    category: cat,
    subcategory: sub,
    region,
    gas,
    value,
    unit,
    description: desc,
    isDefault: false,
    isActive: true,
    metadata: {
      publishedYear: PUBLISHED_YEAR,
      citation: CITATION,
      url: CITED_URL,
      sheetName: sheet,
    },
    ...extra,
  };
}

// ── Find header row by scanning for "Activity" in col[0] ────
function findHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    if (str(rows[i]?.[0]).toLowerCase() === "activity") return i;
  }
  return -1;
}

/** Classify a DEFRA sheet into our EFCategory + metadata. */
function classifySheet(
  sheetName: string
): { category: EFCategory; scope: EFScope; activityType: EFActivityType } {
  const lower = sheetName.toLowerCase();
  if (lower.includes("waste") || lower.includes("disposal") || lower.includes("recycl"))
    return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" };
  if (lower.includes("refrigerant") || lower.includes("kyoto"))
    return { category: "REFRIGERANT_GWP", scope: "SCOPE_1", activityType: "REFRIGERANT_LEAKAGE" };
  if (lower.includes("business travel") || lower.includes("air") || lower.includes("passenger"))
    return { category: "TRANSPORT_MODE", scope: "SCOPE_3", activityType: "BUSINESS_TRAVEL" };
  if (lower.includes("freight") || lower.includes("haul") || lower.includes("delivery veh"))
    return { category: "VEHICLE_DISTANCE", scope: "SCOPE_1", activityType: "MOBILE_COMBUSTION" };
  if (lower.includes("fuel") || lower.includes("bioenergy") || lower.includes("heat"))
    return { category: "FUEL_COMBUSTION", scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" };
  if (lower.includes("electricity") || lower.includes("grid") || lower.includes("transmission"))
    return { category: "GRID_EF", scope: "SCOPE_2", activityType: "GRID_ELECTRICITY" };
  if (lower.includes("material") || lower.includes("supply chain") || lower.includes("upstream"))
    return { category: "MATERIAL", scope: "SCOPE_3", activityType: "SUPPLY_CHAIN" };
  if (lower.includes("vehicle") || lower.includes("managed assets"))
    return { category: "VEHICLE_DISTANCE", scope: "SCOPE_1", activityType: "MOBILE_COMBUSTION" };
  if (lower.includes("homework") || lower.includes("hotel") || lower.includes("travel"))
    return { category: "TRANSPORT_MODE", scope: "SCOPE_3", activityType: "BUSINESS_TRAVEL" };
  if (lower.includes("water"))
    return { category: "WATER", scope: "SCOPE_3", activityType: "SUPPLY_CHAIN" };
  if (lower.includes("wtt"))
    return { category: "MATERIAL", scope: "SCOPE_3", activityType: "SUPPLY_CHAIN" };
  if (lower.includes("outside"))
    return { category: "FUEL_COMBUSTION", scope: "CROSS_SCOPE", activityType: "STATIONARY_COMBUSTION" };
  return { category: "FUEL_COMBUSTION", scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" };
}

// ── Generic sheet parser ─────────────────────────────────────
// Finds header row, then parses columns dynamically.
// Each data row: col 0 = activity category, col 1-2 = subcategory/unit, remaining = values
function parseGenericSheet(rows: unknown[][], sheetName: string): EmissionFactor[] {
  const out: EmissionFactor[] = [];
  const headerIdx = findHeaderRow(rows);
  if (headerIdx < 0) return out;

  const headers = (rows[headerIdx] ?? []).map(str);
  const classify = classifySheet(sheetName);

  // Identify column roles from headers
  const unitCol = headers.findIndex((h) => /^unit$/i.test(h));
  // Value columns: anything containing "kg co2e" or "co2e" or "gwp" etc.
  const valueColStart = headers.findIndex(
    (h) => /kg co2e|co2e|gwp|emission factor/i.test(h) && h !== "Activity" && h !== "Unit"
  );

  // Build list of value columns with their gas/pathway info
  const valueCols: { idx: number; label: string; gas: string }[] = [];
  for (let i = valueColStart; i < headers.length; i++) {
    const h = headers[i];
    if (!h) continue;
    let gas = "CO2e";
    const lower = h.toLowerCase();
    if (lower.includes("ch4")) gas = "CH4";
    else if (lower.includes("n2o")) gas = "N2O";
    else if (lower.includes("co2") && !lower.includes("co2e")) gas = "CO2";
    valueCols.push({ idx: i, label: h, gas });
  }

  // If no value columns found, try the last N columns
  if (valueCols.length === 0 && headers.length > 3) {
    for (let i = 3; i < headers.length; i++) {
      if (!headers[i]) continue;
      valueCols.push({ idx: i, label: headers[i], gas: "CO2e" });
    }
  }

  if (valueCols.length === 0) return out;

  // Parse data rows
  let currentCategory = "";
  let currentType = "";
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];

    // Detect continuation rows (col 0 empty → inherits category from previous row)
    const col0 = str(r[0]);
    const col1 = str(r[1]);
    const col2 = unitCol >= 0 ? str(r[unitCol]) : str(r[2]);

    // Skip completely empty rows
    if (!col0 && !col1 && !col2 && num(r[valueCols[0]?.idx]) === undefined) continue;

    // Category column (col 0)
    if (col0) currentCategory = col0;

    // Type/detail column (col 1)
    let detail = col1 || currentType;
    if (col1) currentType = col1;

    // For sheets with extra columns (e.g., Air: Activity, Haul, Class, Unit, ...)
    let label = detail;
    if (unitCol > 2 && str(r[1]) && str(r[2]) && !str(r[2]).toLowerCase().startsWith("kg")) {
      // 3-column identity: Activity, Haul, Class
      label = `${str(r[1])} ${str(r[2])}`;
    } else if (str(r[1])) {
      label = str(r[1]);
    }

    const unit = unitCol >= 0 ? str(r[unitCol]) || "kgCO2e/unit" : "kgCO2e/unit";
    const fullLabel = `${currentCategory} ${label}`.trim();
    const subBase = safeSubcategory(fullLabel);

    for (const vc of valueCols) {
      const value = num(r[vc.idx]);
      if (value === undefined || value === 0) continue;

      // Determine subcategory with value label for multi-column sheets
      const sub = valueCols.length > 1
        ? `${subBase}_${safeSubcategory(vc.label)}`
        : subBase;

      // For waste disposal with pathway columns
      let pathwayNote = "";
      const vcLabel = vc.label.toLowerCase();
      if (vcLabel.includes("open-loop")) pathwayNote = "Open-loop";
      else if (vcLabel.includes("closed-loop")) pathwayNote = "Closed-loop";
      else if (vcLabel.includes("incinerat")) pathwayNote = "Incineration";

      const desc = pathwayNote
        ? `DEFRA 2025 — ${fullLabel} — ${pathwayNote} — ${value} ${unit}`
        : `DEFRA 2025 — ${fullLabel} — ${vc.label || "total"} — ${value} ${unit}`;

      // Determine gas from value column header
      let gas = vc.gas;
      if (classify.category === "REFRIGERANT_GWP" && vcLabel.includes("total")) gas = "CO2e";

      out.push(
        ef(classify.category, sub, "GB", gas, value, unit, desc, sheetName, {
          scope: classify.scope,
          activityType: classify.activityType,
        })
      );
    }
  }
  return out;
}

// ── Sheets to skip (no emission factor data) ─────────────────
const SKIP_SHEETS = new Set([
  "introduction",
  "what's new",
  "index",
  "conversions",
  "fuel properties",
  "haul definition",
]);

// ── Main parser ──────────────────────────────────────────────
export function parseDEFRA2025(filePath?: string): ParserResult {
  const path = filePath ?? resolve(__dirname, "../../data/ef-sources/defra-2025.xlsx");
  let wb: WorkBook;
  try {
    wb = read(path, { type: "file" });
  } catch {
    return {
      source: SOURCE,
      version: VERSION,
      factorCount: 0,
      factors: [],
      warnings: [
        `DEFRA 2025 XLSX not found at ${path}. Download from ${CITED_URL} and place as defra-2025.xlsx.`,
      ],
    };
  }

  const allFactors: EmissionFactor[] = [];
  const warnings: string[] = [];

  for (const sheetName of wb.SheetNames) {
    const lower = sheetName.toLowerCase().trim();
    if (SKIP_SHEETS.has(lower)) continue;

    const sheet: Sheet = wb.Sheets[sheetName];
    const rows = utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
    if (rows.length === 0) continue;

    const headerIdx = findHeaderRow(rows);
    if (headerIdx < 0) {
      warnings.push(`Sheet "${sheetName}": no "Activity" header row found — skipped`);
      continue;
    }

    try {
      const factors = parseGenericSheet(rows, sheetName);
      allFactors.push(...factors);
      console.log(`  DEFRA "${sheetName}": ${factors.length} factors`);
    } catch (err) {
      warnings.push(`Sheet "${sheetName}": parse error — ${(err as Error).message}`);
    }
  }

  return {
    source: SOURCE,
    version: VERSION,
    factorCount: allFactors.length,
    factors: allFactors,
    warnings,
  };
}

// ── Standalone test ──────────────────────────────────────────
const isMain = process.argv[1]?.includes("defra-2025");
if (isMain) {
  const result = parseDEFRA2025();
  console.log(`Parsed ${result.factorCount} factors from DEFRA 2025`);
  if (result.warnings.length > 0) {
    console.log("Warnings:");
    result.warnings.forEach((w) => console.log(`  ${w}`));
  }
}
