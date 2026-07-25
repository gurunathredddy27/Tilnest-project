/**
 * Parser for USEEIO v2.5 (US Environmentally Extended Input-Output model).
 * Source: https://catalog.data.gov/dataset/useeio-v2-5-models
 *
 * Parses the D matrix (total GHG impact intensity per sector) and
 * commodities_meta sheet from the USEEIO v2.5 kingbird-22 XLSX model.
 *
 * File expected at: data/ef-sources/useeio-v2.5-kingbird-22.xlsx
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

const SOURCE: EFSource = "USEEIO_V25";
const VERSION = "2.5";
const PUBLISHED_YEAR = 2024;
const CITED_URL =
  "https://www.epa.gov/land-research/us-environmentally-extended-input-output-useeio-model";
const CITATION =
  "US EPA USEEIO v2.5 (kingbird-22, EXIOBASE-coupled) — US Environmentally Extended Input-Output Model";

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
  return s
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toUpperCase();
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

// ── USEEIO sector-to-EEIO category mapping ───────────────────
// Maps NAICS-based sector codes to our EEIO subcategories
function mapSectorToEEIO(sectorCode: string, sectorName: string): string {
  const code = sectorCode.replace(/\/US$/, "").toUpperCase();
  const name = sectorName.toLowerCase();

  // Agriculture
  if (code.startsWith("11")) return "AGRICULTURE_FORESTRY";
  // Mining
  if (code.startsWith("21")) return "MINING";
  // Utilities
  if (code.startsWith("22")) return "UTILITIES";
  // Construction
  if (code === "23") return "CONSTRUCTION";
  // Manufacturing
  if (code.startsWith("31") || code.startsWith("32") || code.startsWith("33")) {
    if (name.includes("food")) return "FOOD_PROCESSING";
    if (name.includes("beverage")) return "BEVERAGE_PROCESSING";
    if (name.includes("textile")) return "TEXTILE_MANUFACTURING";
    if (name.includes("wood")) return "WOOD_PRODUCTS";
    if (name.includes("paper")) return "PAPER_PRODUCTS";
    if (name.includes("print")) return "PRINTING";
    if (name.includes("petroleum") || name.includes("coal")) return "PETROLEUM_CHEMICALS";
    if (name.includes("chemical")) return "CHEMICALS";
    if (name.includes("plastic") || name.includes("rubber")) return "PLASTICS_RUBBER";
    if (name.includes("nonmetal") || name.includes("mineral")) return "NONMETALLIC_MINERALS";
    if (name.includes("primary metal")) return "PRIMARY_METALS";
    if (name.includes("fabricated metal")) return "FABRICATED_METALS";
    if (name.includes("motor") || name.includes("vehicle")) return "MOTOR_VEHICLES";
    if (name.includes("transport")) return "TRANSPORT_EQUIPMENT";
    if (name.includes("computer") || name.includes("electronic")) return "ELECTRONICS";
    if (name.includes("electrical")) return "ELECTRICAL_EQUIPMENT";
    if (name.includes("machinery")) return "MACHINERY";
    if (name.includes("furniture")) return "FURNITURE";
    return "OTHER_MANUFACTURING";
  }
  // Wholesale/Retail
  if (code.startsWith("42")) return "WHOLESALE";
  if (code.startsWith("44") || code.startsWith("45")) return "RETAIL";
  // Transportation
  if (code.startsWith("48") || code.startsWith("49")) return "TRANSPORTATION";
  // Information
  if (code.startsWith("51")) return "INFORMATION";
  // Finance
  if (code.startsWith("52")) return "FINANCE_INSURANCE";
  // Real estate
  if (code.startsWith("53")) return "REAL_ESTATE";
  // Professional services
  if (code.startsWith("54")) return "PROFESSIONAL_SERVICES";
  // Management
  if (code.startsWith("55")) return "MANAGEMENT_OF_COMPANIES";
  // Administrative
  if (code.startsWith("56")) return "ADMINISTRATIVE_SERVICES";
  // Education
  if (code.startsWith("61")) return "EDUCATION";
  // Health
  if (code.startsWith("62")) return "HEALTH_CARE";
  // Accommodation/Food
  if (code.startsWith("72")) return "ACCOMMODATION_FOOD_SERVICES";
  // Arts/Entertainment
  if (code.startsWith("71")) return "ARTS_ENTERTAINMENT";
  // Other services
  if (code.startsWith("81")) return "OTHER_SERVICES";
  // Public administration
  if (code.startsWith("92")) return "PUBLIC_ADMINISTRATION";

  // Fallback: use the sector code directly
  return `SECTOR_${safeSubcategory(code)}`;
}

// ── Main Parser ──────────────────────────────────────────────
export function parseUseeio(filePath?: string): ParserResult {
  const path =
    filePath ?? resolve(__dirname, "../../data/ef-sources/useeio-v2.5-kingbird-22.xlsx");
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
        `USEEIO v2.5 data file not found at ${path}. Download from ${CITED_URL} and place as useeio-v2.5-kingbird-22.xlsx.`,
      ],
    };
  }

  const allFactors: EmissionFactor[] = [];
  const warnings: string[] = [];

  // ── Parse commodities_meta sheet ───────────────────────────
  const metaSheet = wb.Sheets["commodities_meta"];
  if (!metaSheet) {
    warnings.push("Sheet 'commodities_meta' not found — cannot map sector names");
    return { source: SOURCE, version: VERSION, factorCount: 0, factors: [], warnings };
  }

  const metaRows = utils.sheet_to_json<unknown[]>(metaSheet, {
    header: 1,
    defval: "",
  });

  // Build sector code → name mapping
  // Headers are typically: sector_code, sector_name, ...
  const metaHeaders = (metaRows[0] ?? []).map(str);
  const codeCol = metaHeaders.findIndex((h) => /code|sector|id/i.test(h));
  const nameCol = metaHeaders.findIndex((h) => /name|description|label/i.test(h));

  const sectorNames: Record<string, string> = {};
  for (let i = 1; i < metaRows.length; i++) {
    const r = metaRows[i];
    const code = str(codeCol >= 0 ? r[codeCol] : r[0]);
    const name = str(nameCol >= 0 ? r[nameCol] : r[1]);
    if (code) sectorNames[code] = name;
  }

  // ── Parse D matrix (total GHG impact intensity per sector) ──
  // D has rows: indicator (GHG in kg CO2e), columns: sector codes
  const dSheet = wb.Sheets["D"];
  if (!dSheet) {
    warnings.push("Sheet 'D' not found — cannot extract GHG intensities");
    return { source: SOURCE, version: VERSION, factorCount: 0, factors: [], warnings };
  }

  const dRows = utils.sheet_to_json<unknown[]>(dSheet, {
    header: 1,
    defval: "",
  });

  if (dRows.length < 2) {
    warnings.push("D matrix has insufficient rows");
    return { source: SOURCE, version: VERSION, factorCount: 0, factors: [], warnings };
  }

  // D matrix: row 0 = header (indicator + sector codes), row 1 = GHG values
  const dHeaders = (dRows[0] ?? []).map(str);

    // Find the GHG row (usually "Greenhouse Gases" or "GHG" or "kg CO2 eq")
    for (let r = 1; r < dRows.length; r++) {
      const row = dRows[r];
      const indicator = str(row[0]).toLowerCase();
      if (
        !indicator.includes("greenhouse") &&
        !indicator.includes("ghg") &&
        !indicator.includes("co2")
      )
        continue;

      for (let c = 1; c < dHeaders.length; c++) {
        const sectorCode = dHeaders[c];
        if (!sectorCode) continue;

        const value = num(row[c]);
        if (value === undefined || value === 0) continue;

        // Sector codes in D may have /US suffix — strip for lookup but keep for display
        const lookupCode = sectorCode.replace(/\/US$/i, "");
        const sectorName = sectorNames[sectorCode] || sectorNames[lookupCode] || sectorCode;
        const eeioCategory = mapSectorToEEIO(lookupCode, sectorName);
        const subcategory = `USEEIO_${eeioCategory}_${safeSubcategory(lookupCode)}`;

        // D matrix values are in kg CO2e per $ output
        allFactors.push(
          ef(
            "EEIO",
            subcategory,
            "US",
            "CO2e",
            value / 1000,
            "tCO2e/$",
            `USEEIO v2.5 — ${sectorCode} (${sectorName}) — ${value} kgCO2e/$ — ${str(row[0])}`,
            "D"
          )
        );
      }
      break; // Only take the first GHG row
    }

  // ── Parse N matrix (total environmental impact per $ output) ──
  const nSheet = wb.Sheets["N"];
  if (nSheet) {
    const nRows = utils.sheet_to_json<unknown[]>(nSheet, {
      header: 1,
      defval: "",
    });

    if (nRows.length >= 2) {
      const nHeaders = (nRows[0] ?? []).map(str);

      for (let r = 1; r < nRows.length; r++) {
        const row = nRows[r];
        const indicator = str(row[0]);
        if (!indicator.toLowerCase().includes("ghg") && !indicator.toLowerCase().includes("co2")) continue;

        for (let c = 1; c < nHeaders.length; c++) {
          const sectorCode = nHeaders[c];
          if (!sectorCode) continue;

          const value = num(row[c]);
          if (value === undefined || value === 0) continue;

          const lookupCode = sectorCode.replace(/\/US$/i, "");
          const sectorName = sectorNames[sectorCode] || sectorNames[lookupCode] || sectorCode;
          const eeioCategory = mapSectorToEEIO(lookupCode, sectorName);
          const subcategory = `USEEIO_${eeioCategory}_${safeSubcategory(lookupCode)}_CONSUMPTION`;

          allFactors.push(
            ef(
              "EEIO",
              subcategory,
              "US",
              "CO2e",
              value / 1000,
              "tCO2e/$",
              `USEEIO v2.5 — ${sectorCode} (${sectorName}) — ${value} kgCO2e/$ — consumption-based — ${indicator}`,
              "N",
              { scope: "CROSS_SCOPE" }
            )
          );
        }
        break;
      }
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
const isMain = process.argv[1]?.includes("useeio");
if (isMain) {
  const result = parseUseeio();
  console.log(`Parsed ${result.factorCount} factors from USEEIO v2.5`);
  if (result.warnings.length > 0) {
    console.log("Warnings:");
    result.warnings.forEach((w) => console.log(`  ${w}`));
  }
}
