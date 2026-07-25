/**
 * Parser for US EPA WASTE REDUCTION MODEL (WARM) v16.
 * Source: https://www.epa.gov/warm
 *
 * Parses the Summary Data sheet (GHG MTCO2E per material per pathway)
 * and Landfilling EFs sheet from the WARM v16 XLSX workbook.
 *
 * File expected at: data/ef-sources/epa-warm-v16.xls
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

const SOURCE: EFSource = "EPA_WARM_V16";
const VERSION = "16";
const PUBLISHED_YEAR = 2023;
const CITED_URL = "https://www.epa.gov/warm";
const CITATION =
  "US EPA Waste Reduction Model (WARM) v16 — Emission factors for waste management pathways";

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

// ── WARM material type mapping ───────────────────────────────
// Maps WARM material names to our waste category subcategories
const WARM_MATERIAL_MAP: Record<string, { wasteCategory: string; scope: EFScope }> = {
  "aluminum cans": { wasteCategory: "METALS_ALUMINUM", scope: "SCOPE_3" },
  "steel cans": { wasteCategory: "METALS_STEEL", scope: "SCOPE_3" },
  "glass": { wasteCategory: "GLASS", scope: "SCOPE_3" },
  "mixed paper": { wasteCategory: "PAPER_MIXED", scope: "SCOPE_3" },
  "newspaper": { wasteCategory: "PAPER_NEWSPAPER", scope: "SCOPE_3" },
  "corrugated cardboard": { wasteCategory: "PAPER_CARDBOARD", scope: "SCOPE_3" },
  "magazines": { wasteCategory: "PAPER_MAGAZINES", scope: "SCOPE_3" },
  "office paper": { wasteCategory: "PAPER_OFFICE", scope: "SCOPE_3" },
  "mixed plastics": { wasteCategory: "PLASTICS_MIXED", scope: "SCOPE_3" },
  "hdpe": { wasteCategory: "PLASTICS_HDPE", scope: "SCOPE_3" },
  "pet": { wasteCategory: "PLASTICS_PET", scope: "SCOPE_3" },
  "mixed food waste": { wasteCategory: "FOOD_MIXED", scope: "SCOPE_3" },
  "food waste": { wasteCategory: "FOOD_MIXED", scope: "SCOPE_3" },
  "yard trimmings": { wasteCategory: "YARD_TRIMMINGS", scope: "SCOPE_3" },
  "mixed organics": { wasteCategory: "ORGANICS_MIXED", scope: "SCOPE_3" },
  "mixed metals": { wasteCategory: "METALS_MIXED", scope: "SCOPE_3" },
  "mixed textiles": { wasteCategory: "TEXTILES_MIXED", scope: "SCOPE_3" },
  "mixed wood": { wasteCategory: "WOOD_MIXED", scope: "SCOPE_3" },
  "carpet": { wasteCategory: "CARPET", scope: "SCOPE_3" },
  "tires": { wasteCategory: "TIRES", scope: "SCOPE_3" },
  "mixed c&d": { wasteCategory: "CND_MIXED", scope: "SCOPE_3" },
  "asphalt concrete": { wasteCategory: "CND_ASPHALT", scope: "SCOPE_3" },
  "bricks": { wasteCategory: "CND_BRICKS", scope: "SCOPE_3" },
  "concrete": { wasteCategory: "CND_CONCRETE", scope: "SCOPE_3" },
  "drywall": { wasteCategory: "CND_DRYWALL", scope: "SCOPE_3" },
  "mixed electronics": { wasteCategory: "ELECTRONICS_MIXED", scope: "SCOPE_3" },
  "desktop computers": { wasteCategory: "ELECTRONICS_DESKTOP", scope: "SCOPE_3" },
  "portable devices": { wasteCategory: "ELECTRONICS_PORTABLE", scope: "SCOPE_3" },
  "flat-panel displays": { wasteCategory: "ELECTRONICS_DISPLAY", scope: "SCOPE_3" },
};

// WARM pathway → EFCategory + activity metadata
function mapPathway(pathway: string): {
  category: EFCategory;
  scope: EFScope;
  activityType: EFActivityType;
  pathwayKey: string;
} {
  const lower = pathway.toLowerCase();
  if (lower.includes("source reduction") || lower.includes("source reduction"))
    return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL", pathwayKey: "SOURCE_REDUCTION" };
  if (lower.includes("recycling"))
    return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL", pathwayKey: "RECYCLING" };
  if (lower.includes("composting"))
    return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL", pathwayKey: "COMPOSTING" };
  if (lower.includes("landfilling") || lower.includes("landfill"))
    return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL", pathwayKey: "LANDFILL" };
  if (lower.includes("combustion") || lower.includes("incinerat"))
    return { category: "TREATMENT", scope: "SCOPE_1", activityType: "WASTE_DISPOSAL", pathwayKey: "INCINERATION" };
  if (lower.includes("anaerobic") || lower.includes("ad"))
    return { category: "TREATMENT", scope: "SCOPE_1", activityType: "WASTE_DISPOSAL", pathwayKey: "ANAEROBIC_DIGESTION" };
  return { category: "TREATMENT", scope: "SCOPE_3", activityType: "WASTE_DISPOSAL", pathwayKey: safeSubcategory(pathway) };
}

// ── Summary Data parser ──────────────────────────────────────
function parseSummaryData(rows: unknown[][], sheetName: string): EmissionFactor[] {
  const factors: EmissionFactor[] = [];
  if (rows.length < 3) return factors;

  // Row 0 is typically the header row with pathway names
  // Row 1 onwards are material types with values
  const headers = (rows[0] ?? []).map(str);

  // Find the material name column (usually first column)
  const materialCol = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const material = str(r[materialCol]);
    if (!material) continue;

    const mapping = WARM_MATERIAL_MAP[material.toLowerCase()];
    const wasteCategory = mapping?.wasteCategory || safeSubcategory(material);

    for (let j = 1; j < headers.length; j++) {
      const pathway = headers[j];
      if (!pathway) continue;

      const value = num(r[j]);
      if (value === undefined) continue;

      const pathwayInfo = mapPathway(pathway);
      const subcategory = `WARM_${wasteCategory}_${pathwayInfo.pathwayKey}`;

      // WARM values are in MTCO2E/ton — convert to tCO2e/tonne (same unit, just rename)
      factors.push(
        ef(
          pathwayInfo.category,
          subcategory,
          "US",
          "CO2e",
          value,
          "tCO2e/tonne",
          `WARM v16 — ${material} — ${pathway} — ${value} MTCO2E/ton`,
          sheetName,
          {
            scope: pathwayInfo.scope,
            activityType: pathwayInfo.activityType,
          }
        )
      );
    }
  }

  return factors;
}

// ── Landfilling EFs parser ───────────────────────────────────
function parseLandfillingEFs(rows: unknown[][], sheetName: string): EmissionFactor[] {
  const factors: EmissionFactor[] = [];
  if (rows.length < 2) return factors;

  const headers = (rows[0] ?? []).map(str);

  // Look for material, CH4, CO2, N2O columns
  const matCol = headers.findIndex((h) => /material|type|category/i.test(h));
  const ch4Col = headers.findIndex((h) => /^ch4|methane/i.test(h));
  const co2Col = headers.findIndex((h) => /^co2|carbon/i.test(h));
  const n2oCol = headers.findIndex((h) => /^n2o|nitrous/i.test(h));

  if (matCol < 0) return factors;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const material = str(r[matCol]);
    if (!material) continue;

    const mapping = WARM_MATERIAL_MAP[material.toLowerCase()];
    const wasteCategory = mapping?.wasteCategory || safeSubcategory(material);

    if (ch4Col >= 0) {
      const val = num(r[ch4Col]);
      if (val !== undefined) {
        factors.push(
          ef(
            "TREATMENT",
            `WARM_LANDFILL_${wasteCategory}_CH4`,
            "US",
            "CH4",
            val,
            "MTCO2E/ton",
            `WARM v16 — Landfill CH4 — ${material}`,
            sheetName,
            { scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" }
          )
        );
      }
    }

    if (co2Col >= 0) {
      const val = num(r[co2Col]);
      if (val !== undefined) {
        factors.push(
          ef(
            "TREATMENT",
            `WARM_LANDFILL_${wasteCategory}_CO2`,
            "US",
            "CO2",
            val,
            "MTCO2E/ton",
            `WARM v16 — Landfill CO2 — ${material}`,
            sheetName,
            { scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" }
          )
        );
      }
    }

    if (n2oCol >= 0) {
      const val = num(r[n2oCol]);
      if (val !== undefined) {
        factors.push(
          ef(
            "TREATMENT",
            `WARM_LANDFILL_${wasteCategory}_N2O`,
            "US",
            "N2O",
            val,
            "MTCO2E/ton",
            `WARM v16 — Landfill N2O — ${material}`,
            sheetName,
            { scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" }
          )
        );
      }
    }
  }

  return factors;
}

// ── Main Parser ──────────────────────────────────────────────
export function parseEpaWarm(filePath?: string): ParserResult {
  const path =
    filePath ?? resolve(__dirname, "../../data/ef-sources/epa-warm-v16.xls");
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
        `EPA WARM v16 data file not found at ${path}. Download from ${CITED_URL} and place as epa-warm-v16.xls.`,
      ],
    };
  }

  const allFactors: EmissionFactor[] = [];
  const warnings: string[] = [];

  for (const sheetName of wb.SheetNames) {
    const sheet: Sheet = wb.Sheets[sheetName];
    const rows = utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    });
    if (rows.length === 0) continue;

    const lower = sheetName.toLowerCase();

    // Parse Summary Data sheet (main GHG factors)
    if (lower.includes("summary data") && !lower.includes("nrg") && !lower.includes("econ")) {
      try {
        const factors = parseSummaryData(rows, sheetName);
        allFactors.push(...factors);
        console.log(`  Summary Data: ${factors.length} factors`);
      } catch (err) {
        warnings.push(`Sheet "${sheetName}": parse error — ${(err as Error).message}`);
      }
    }

    // Parse Landfilling EFs sheet
    if (lower.includes("landfilling") && lower.includes("ef")) {
      try {
        const factors = parseLandfillingEFs(rows, sheetName);
        allFactors.push(...factors);
        console.log(`  Landfilling EFs: ${factors.length} factors`);
      } catch (err) {
        warnings.push(`Sheet "${sheetName}": parse error — ${(err as Error).message}`);
      }
    }
  }

  // Warn about unmatched expected sheets
  const expectedSheets = ["summary data", "landfilling efs"];
  for (const expected of expectedSheets) {
    if (!wb.SheetNames.some((n) => n.toLowerCase().includes(expected))) {
      warnings.push(`Expected sheet matching "${expected}" — not found in workbook`);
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
const isMain = process.argv[1]?.includes("epa-warm");
if (isMain) {
  const result = parseEpaWarm();
  console.log(`Parsed ${result.factorCount} factors from EPA WARM v16`);
  if (result.warnings.length > 0) {
    console.log("Warnings:");
    result.warnings.forEach((w) => console.log(`  ${w}`));
  }
}
