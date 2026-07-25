/**
 * Parser for NGA (National Greenhouse Accounts) Factors 2025.
 * Source: DCCEEW — national-greenhouse-account-factors-2025.xlsx
 *
 * Parses 25+ worksheets with multi-row headers into EmissionFactor documents.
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

const SOURCE: EFSource = "NGA_2025";
const VERSION = "2025";
const PUBLISHED_YEAR = 2025;
const CITED_URL =
  "https://www.dcceew.gov.au/sites/default/files/documents/national-greenhouse-account-factors-2025.xlsx";
const CITATION = "Australian Government DCCEEW — National Greenhouse Accounts Factors 2025";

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

type SheetParser = {
  name: string;
  parse(rows: unknown[][], sheetName: string): EmissionFactor[];
};

const parsers: SheetParser[] = [
  // ── Table 1: Location-based grid electricity EF ────────────
  {
    name: "Table 1",
    parse(rows, sheet) {
      // rows[0] = title, rows[1] = headers, rows[2] = units, rows[3+] = data
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const s2 = num(r[1]);
        const s3 = num(r[2]);
        if (!state) continue;
        const key = safeSubcategory(state);
        if (s2 !== undefined) {
          out.push(ef("GRID_EF", `LOCATION_${key}`, "AU", "CO2e", s2, "kgCO2e/kWh",
            `NGA 2025 — Location-based grid EF — ${state}`, sheet,
            { scope: "SCOPE_2", activityType: "GRID_ELECTRICITY" }));
        }
        if (s3 !== undefined) {
          out.push(ef("GRID_EF", `LOCATION_S3_${key}`, "AU", "CO2e", s3, "kgCO2e/kWh",
            `NGA 2025 — Location-based Scope 3 T&D — ${state}`, sheet,
            { scope: "SCOPE_3" }));
        }
      }
      return out;
    },
  },

  // ── Table 2: Market-based grid electricity EF ──────────────
  {
    name: "Table 2",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const s2 = num(r[1]);
        const s3 = num(r[2]);
        if (!state) continue;
        const key = safeSubcategory(state);
        if (s2 !== undefined) {
          out.push(ef("GRID_EF", `MARKET_${key}`, "AU", "CO2e", s2, "kgCO2e/kWh",
            `NGA 2025 — Market-based grid EF — ${state}`, sheet,
            { scope: "SCOPE_2", activityType: "GRID_ELECTRICITY" }));
        }
        if (s3 !== undefined) {
          out.push(ef("GRID_EF", `MARKET_S3_${key}`, "AU", "CO2e", s3, "kgCO2e/kWh",
            `NGA 2025 — Market-based Scope 3 T&D — ${state}`, sheet,
            { scope: "SCOPE_3" }));
        }
      }
      return out;
    },
  },

  // ── Table 3: Grid electricity emission factors (single EF per grid) ──
  {
    name: "Table 3",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const grid = str(r[0]);
        const val = num(r[1]);
        if (!grid || val === undefined) continue;
        out.push(ef("GRID_EF", safeSubcategory(grid), "AU", "CO2e", val, "kgCO2e/kWh",
          `NGA 2025 — Grid EF — ${grid}`, sheet,
          { scope: "SCOPE_2", activityType: "GRID_ELECTRICITY" }));
      }
      return out;
    },
  },

  // ── Table 4: Solid fuel combustion (Scope 1 + Scope 3) ────
  {
    name: "Table 4",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      // headers: Fuel | Energy Content | S1 CO2 | S1 CH4 | S1 N2O | S1 CO2e | S3 CO2e
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const fuel = str(r[0]);
        if (!fuel) continue;
        const key = safeSubcategory(fuel);
        const ec = num(r[1]);
        const co2 = num(r[2]);
        const ch4 = num(r[3]);
        const n2o = num(r[4]);
        const s1co2e = num(r[5]);
        const s3co2e = num(r[6]);
        if (ec !== undefined) {
          out.push(ef("FUEL_PROPERTY", `ENERGY_${key}`, "AU", "ALL", ec, "GJ/t",
            `NGA 2025 — Energy content — ${fuel}`, sheet));
        }
        if (co2 !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CO2`, "AU", "CO2", co2, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CO2 — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (ch4 !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CH4`, "AU", "CH4", ch4, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CH4 — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (n2o !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_N2O`, "AU", "N2O", n2o, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 N2O — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (s1co2e !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CO2E`, "AU", "CO2e", s1co2e, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CO2e — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (s3co2e !== undefined) {
          out.push(ef("FUEL_WTT", `${key}_WTT`, "AU", "CO2e", s3co2e, "kgCO2e/GJ",
            `NGA 2025 — Scope 3 WTT — ${fuel}`, sheet,
            { scope: "SCOPE_3", activityType: "STATIONARY_COMBUSTION" }));
        }
      }
      return out;
    },
  },

  // ── Table 5: Gaseous fuels (Scope 1 + Scope 3) ────────────
  {
    name: "Table 5",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const fuel = str(r[0]);
        if (!fuel) continue;
        const key = safeSubcategory(fuel);
        const ec = num(r[1]);
        const co2 = num(r[2]);
        const ch4 = num(r[3]);
        const n2o = num(r[4]);
        const co2e = num(r[5]);
        if (ec !== undefined) {
          out.push(ef("FUEL_PROPERTY", `ENERGY_${key}`, "AU", "ALL", ec, "GJ/m3",
            `NGA 2025 — Energy content — ${fuel}`, sheet));
        }
        if (co2 !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CO2`, "AU", "CO2", co2, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CO2 — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (ch4 !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CH4`, "AU", "CH4", ch4, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CH4 — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (n2o !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_N2O`, "AU", "N2O", n2o, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 N2O — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (co2e !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CO2E`, "AU", "CO2e", co2e, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CO2e — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
      }
      return out;
    },
  },

  // ── Table 6: Natural gas WTT by state (Scope 3) ───────────
  {
    name: "Table 6",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const metro = num(r[1]);
        const nonMetro = num(r[2]);
        if (!state) continue;
        const key = safeSubcategory(state);
        if (metro !== undefined) {
          out.push(ef("FUEL_WTT", `NATURAL_GAS_${key}_METRO`, "AU", "CO2e", metro, "kgCO2e/GJ",
            `NGA 2025 — Gas WTT metro — ${state}`, sheet, { scope: "SCOPE_3" }));
        }
        if (nonMetro !== undefined) {
          out.push(ef("FUEL_WTT", `NATURAL_GAS_${key}_NON_METRO`, "AU", "CO2e", nonMetro, "kgCO2e/GJ",
            `NGA 2025 — Gas WTT non-metro — ${state}`, sheet, { scope: "SCOPE_3" }));
        }
      }
      return out;
    },
  },

  // ── Table 7: Ethane (Scope 3) ─────────────────────────────
  {
    name: "Table 7",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const val = num(r[1]);
        if (!state || val === undefined) continue;
        out.push(ef("FUEL_WTT", `ETHANE_${safeSubcategory(state)}`, "AU", "CO2e", val, "kgCO2e/GJ",
          `NGA 2025 — Ethane WTT — ${state}`, sheet, { scope: "SCOPE_3" }));
      }
      return out;
    },
  },

  // ── Table 8: Liquid fuels stationary (Scope 1 + Scope 3) ──
  {
    name: "Table 8",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const fuel = str(r[0]);
        if (!fuel) continue;
        const key = safeSubcategory(fuel);
        const ec = num(r[1]);
        const co2 = num(r[2]);
        const ch4 = num(r[3]);
        const n2o = num(r[4]);
        const co2e = num(r[5]);
        const s3 = num(r[6]);
        if (ec !== undefined) {
          out.push(ef("FUEL_PROPERTY", `ENERGY_${key}`, "AU", "ALL", ec, "GJ/unit",
            `NGA 2025 — Energy content — ${fuel}`, sheet));
        }
        if (co2e !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `${key}_CO2E`, "AU", "CO2e", co2e, "kgCO2e/GJ",
            `NGA 2025 — Scope 1 CO2e — ${fuel}`, sheet,
            { scope: "SCOPE_1", activityType: "STATIONARY_COMBUSTION" }));
        }
        if (s3 !== undefined) {
          out.push(ef("FUEL_WTT", `${key}_WTT`, "AU", "CO2e", s3, "kgCO2e/GJ",
            `NGA 2025 — Scope 3 WTT — ${fuel}`, sheet, { scope: "SCOPE_3" }));
        }
      }
      return out;
    },
  },

  // ── Table 9: Transport fuels (Scope 1 + Scope 3) ──────────
  {
    name: "Table 9",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const transport = str(r[0]);
        const fuel = str(r[1]);
        if (!fuel) continue;
        const label = transport ? `${transport}_${fuel}` : fuel;
        const key = safeSubcategory(label);
        const ec = num(r[2]);
        const co2 = num(r[3]);
        const ch4 = num(r[4]);
        const n2o = num(r[5]);
        const co2e = num(r[6]);
        const s3 = num(r[7]);
        if (co2e !== undefined) {
          out.push(ef("FUEL_COMBUSTION", `MOBILE_${key}_CO2E`, "AU", "CO2e", co2e, "kgCO2e/GJ",
            `NGA 2025 — Mobile Scope 1 CO2e — ${label}`, sheet,
            { scope: "SCOPE_1", activityType: "MOBILE_COMBUSTION" }));
        }
        if (s3 !== undefined) {
          out.push(ef("FUEL_WTT", `MOBILE_${key}_WTT`, "AU", "CO2e", s3, "kgCO2e/GJ",
            `NGA 2025 — Mobile Scope 3 WTT — ${label}`, sheet, { scope: "SCOPE_3" }));
        }
      }
      return out;
    },
  },

  // ── Table 10: Refrigerant leakage rates ────────────────────
  {
    name: "Table 10",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const product = str(r[0]);
        const rate = num(r[1]);
        if (!product || rate === undefined) continue;
        out.push(ef("EQUIPMENT_LEAK_RATE", safeSubcategory(product), "AU", "ALL", rate, "percent",
          `NGA 2025 — Leakage rate — ${product}`, sheet));
      }
      return out;
    },
  },

  // ── Table 11: Refrigerant GWP (AR5) ───────────────────────
  {
    name: "Table 11",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const ref = str(r[0]);
        const gwp = num(r[1]);
        if (!ref || gwp === undefined) continue;
        const gasName = ref.split("(")[0].trim();
        out.push(ef("REFRIGERANT_GWP", safeSubcategory(ref), "AU", gasName, gwp, "dimensionless",
          `NGA 2025 — GWP AR5 — ${ref}`, sheet));
      }
      return out;
    },
  },

  // ── Table 12: Carbonate calcination (Scope 1) ──────────────
  {
    name: "Table 12",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const source = str(r[0]);
        const val = num(r[1]);
        if (!source || val === undefined) continue;
        out.push(ef("INDUSTRIAL_PROCESS", `CALCINATION_${safeSubcategory(source)}`, "AU", "CO2e", val, "tCO2e/tonne",
          `NGA 2025 — Calcination — ${source}`, sheet,
          { scope: "SCOPE_1", activityType: "INDUSTRIAL_PROCESS" }));
      }
      return out;
    },
  },

  // ── Table 13: Carbonates in clay materials (Scope 1) ───────
  {
    name: "Table 13",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const iccf = num(r[1]);
        const efVal = num(r[2]);
        if (!state || efVal === undefined) continue;
        out.push(ef("INDUSTRIAL_PROCESS", `CLAY_${safeSubcategory(state)}`, "AU", "CO2e", efVal, "tCO2e/t clay",
          `NGA 2025 — Clay carbonates — ${state}`, sheet,
          { scope: "SCOPE_1", activityType: "INDUSTRIAL_PROCESS" }));
      }
      return out;
    },
  },

  // ── Table 14: Soda ash (Scope 1) ───────────────────────────
  {
    name: "Table 14",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const source = str(r[0]);
        const val = num(r[1]);
        if (!source || val === undefined) continue;
        out.push(ef("INDUSTRIAL_PROCESS", `SODA_ASH_${safeSubcategory(source)}`, "AU", "CO2e", val, "tCO2e/tonne",
          `NGA 2025 — Soda ash — ${source}`, sheet,
          { scope: "SCOPE_1", activityType: "INDUSTRIAL_PROCESS" }));
      }
      return out;
    },
  },

  // ── Table 15: Waste mix methane conversion factors ─────────
  {
    name: "Table 15",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const waste = str(r[0]);
        const efVal = num(r[1]);
        const vtm = num(r[2]);
        if (!waste) continue;
        const key = safeSubcategory(waste);
        if (efVal !== undefined) {
          out.push(ef("TREATMENT", `LANDFILL_${key}`, "AU", "CO2e", efVal, "tCO2e/tonne",
            `NGA 2025 — Waste landfill EF — ${waste}`, sheet,
            { scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" }));
        }
        if (vtm !== undefined) {
          out.push(ef("WASTE_MATERIAL", `VTM_${key}`, "AU", "ALL", vtm, "t/m3",
            `NGA 2025 — Volume-to-mass — ${waste}`, sheet));
        }
      }
      return out;
    },
  },

  // ── Table 16: Waste landfill broad stream ──────────────────
  {
    name: "Table 16",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const stream = str(r[0]);
        const efVal = num(r[1]);
        const vtm = num(r[2]);
        if (!stream) continue;
        const key = safeSubcategory(stream);
        if (efVal !== undefined) {
          out.push(ef("TREATMENT", `LANDFILL_BROAD_${key}`, "AU", "CO2e", efVal, "tCO2e/tonne",
            `NGA 2025 — Landfill broad stream — ${stream}`, sheet,
            { scope: "SCOPE_3", activityType: "WASTE_DISPOSAL" }));
        }
        if (vtm !== undefined) {
          out.push(ef("WASTE_MATERIAL", `VTM_BROAD_${key}`, "AU", "ALL", vtm, "t/m3",
            `NGA 2025 — VTM broad stream — ${stream}`, sheet));
        }
      }
      return out;
    },
  },

  // ── Table 17: Wastewater treatment EFs ─────────────────────
  {
    name: "Table 17",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const method = str(r[0]);
        const val = num(r[1]);
        if (!method || val === undefined) continue;
        out.push(ef("WASTEWATER", safeSubcategory(method), "AU", "CO2e", val, "tCO2e/person",
          `NGA 2025 — Wastewater — ${method}`, sheet,
          { scope: "SCOPE_3", activityType: "WASTEWATER" }));
      }
      return out;
    },
  },

  // ── Table 18: Waste incineration (Scope 1) ─────────────────
  {
    name: "Table 18",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const waste = str(r[0]);
        const val = num(r[1]);
        if (!waste || val === undefined) continue;
        out.push(ef("TREATMENT", `INCINERATION_${safeSubcategory(waste)}`, "AU", "CO2e", val, "tCO2e/tonne",
          `NGA 2025 — Incineration — ${waste}`, sheet,
          { scope: "SCOPE_1", activityType: "WASTE_DISPOSAL" }));
      }
      return out;
    },
  },

  // ── Table 19: Biological treatment (Scope 1) ───────────────
  {
    name: "Table 19",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const method = str(r[0]);
        const val = num(r[1]);
        if (!method || val === undefined) continue;
        out.push(ef("BIOLOGICAL_TREATMENT", safeSubcategory(method), "AU", "CO2e", val, "tCO2e/tonne",
          `NGA 2025 — Biological treatment — ${method}`, sheet,
          { scope: "SCOPE_1", activityType: "WASTE_DISPOSAL" }));
      }
      return out;
    },
  },

  // ── Table 25: T&D losses ──────────────────────────────────
  {
    name: "Table 25",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 2; i < rows.length; i++) {
        const r = rows[i];
        const state = str(r[0]);
        const val = num(r[1]);
        if (!state || val === undefined) continue;
        out.push(ef("TD_LOSSES", safeSubcategory(state), "AU", "CO2e", val, "kgCO2e/kWh",
          `NGA 2025 — T&D losses — ${state}`, sheet));
      }
      return out;
    },
  },

  // ── Table 26: Wastewater simplification equations ──────────
  {
    name: "Table 26",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const method = str(r[0]);
        const mcf = num(r[1]);
        const cod = num(r[2]);
        const ch4 = num(r[3]);
        const efVal = num(r[4]);
        if (!method) continue;
        const key = safeSubcategory(method);
        if (mcf !== undefined) {
          out.push(ef("WASTEWATER", `MCF_${key}`, "AU", "ALL", mcf, "dimensionless",
            `NGA 2025 — MCF — ${method}`, sheet));
        }
        if (efVal !== undefined) {
          out.push(ef("WASTEWATER", `EF_${key}`, "AU", "CO2e", efVal, "tCO2e/person",
            `NGA 2025 — Wastewater EF — ${method}`, sheet,
            { scope: "SCOPE_3", activityType: "WASTEWATER" }));
        }
      }
      return out;
    },
  },

  // ── Table 27: Waste incineration simplification ────────────
  {
    name: "Table 27",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const waste = str(r[0]);
        const cc = num(r[1]);
        const fcc = num(r[2]);
        const of_ = num(r[3]);
        const efVal = num(r[5]);
        if (!waste || efVal === undefined) continue;
        out.push(ef("TREATMENT", `INCIN_Simple_${safeSubcategory(waste)}`, "AU", "CO2e", efVal, "tCO2e/tonne",
          `NGA 2025 — Incineration simplified — ${waste}`, sheet,
          { scope: "SCOPE_1", activityType: "WASTE_DISPOSAL" }));
      }
      return out;
    },
  },

  // ── Table 28: Municipal waste incineration ─────────────────
  {
    name: "Table 28",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const waste = str(r[0]);
        const efVal = num(r[6]);
        if (!waste || efVal === undefined) continue;
        out.push(ef("TREATMENT", `INCIN_MUNI_${safeSubcategory(waste)}`, "AU", "CO2e", efVal, "tCO2e/tonne",
          `NGA 2025 — Municipal incineration — ${waste}`, sheet,
          { scope: "SCOPE_1", activityType: "WASTE_DISPOSAL" }));
      }
      return out;
    },
  },

  // ── Table 29: Biological treatment simplification ──────────
  {
    name: "Table 29",
    parse(rows, sheet) {
      const out: EmissionFactor[] = [];
      for (let i = 3; i < rows.length; i++) {
        const r = rows[i];
        const method = str(r[0]);
        const ch4ef = num(r[1]);
        const n2oef = num(r[2]);
        const s1ef = num(r[3]);
        if (!method) continue;
        const key = safeSubcategory(method);
        if (s1ef !== undefined) {
          out.push(ef("BIOLOGICAL_TREATMENT", `S1_${key}`, "AU", "CO2e", s1ef, "tCO2e/tonne",
            `NGA 2025 — Bio treatment Scope 1 — ${method}`, sheet,
            { scope: "SCOPE_1", activityType: "WASTE_DISPOSAL" }));
        }
      }
      return out;
    },
  },
];

// ── Main parser ──────────────────────────────────────────────
export function parseNGA2025(filePath?: string): ParserResult {
  const path = filePath ?? resolve(__dirname, "../../data/ef-sources/nga-2025.xlsx");
  let wb: WorkBook;
  try {
    wb = read(path, { type: "file" });
  } catch (err) {
    return {
      source: SOURCE,
      version: VERSION,
      factorCount: 0,
      factors: [],
      warnings: [`Failed to read XLSX: ${(err as Error).message}. Ensure file exists at ${path}`],
    };
  }

  const allFactors: EmissionFactor[] = [];
  const warnings: string[] = [];

  for (const sheetName of wb.SheetNames) {
    const sheet: Sheet = wb.Sheets[sheetName];
    const rows = utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
    if (rows.length === 0) continue;

    const parser = parsers.find((p) => p.name === sheetName);
    if (!parser) continue;

    try {
      const factors = parser.parse(rows, sheetName);
      allFactors.push(...factors);
    } catch (err) {
      warnings.push(`Sheet "${sheetName}": parse error — ${(err as Error).message}`);
    }
  }

  // Unmatched sheets warning
  for (const sheetName of wb.SheetNames) {
    if (!parsers.find((p) => p.name === sheetName) && sheetName !== "Introduction") {
      warnings.push(`Sheet "${sheetName}": no parser defined — skipped`);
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
const isMain = process.argv[1]?.includes("nga-2025");
if (isMain) {
  const result = parseNGA2025();
  console.log(`Parsed ${result.factorCount} factors from NGA 2025`);
  if (result.warnings.length > 0) {
    console.log("Warnings:");
    result.warnings.forEach((w) => console.log(`  ${w}`));
  }
}
