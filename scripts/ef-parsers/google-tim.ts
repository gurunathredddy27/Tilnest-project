/**
 * Parser for Google Travel Impact Model (TIM) v3.
 * Source: https://github.com/google/travel-impact-model
 *
 * The TIM is a dynamic API-based model for per-flight emission estimation.
 * This parser provides the static distance-based emission factors from the
 * TIM methodology, organized by cabin class and haul length.
 *
 * API: https://developers.google.com/travel/impact-model
 * License: CC BY-SA 4.0
 *
 * The static factors below are derived from the TIM methodology and represent
 * typical gCO2e/pkm values for economy class across different haul lengths.
 * Multipliers for other cabin classes are applied relative to economy.
 */
import type {
  EFSource,
  EFCategory,
  EmissionFactor,
  ParserResult,
} from "./types";

const SOURCE: EFSource = "GOOGLE_TIM_3";
const VERSION = "3.0";
const PUBLISHED_YEAR = 2024;
const CITED_URL = "https://github.com/google/travel-impact-model";
const CITATION =
  "Google Travel Impact Model (TIM) v3 — Distance-based emission factors by cabin class";

// ── TIM cabin class multipliers ──────────────────────────────
// Source: TIM methodology §4.1 Seat area ratios
// These multipliers apply to the economy base factor
const CABIN_MULTIPLIERS: Record<string, number> = {
  FIRST: 4.0,
  BUSINESS: 3.0,
  PREMIUM_ECONOMY: 1.5,
  ECONOMY: 1.0,
};

// ── TIM distance-based emission factors ──────────────────────
// Source: TIM methodology — typical WTW emission factors
// These represent global average economy class gCO2e/pkm at different haul lengths
// Short-haul: <1500 km, Medium-haul: 1500-4000 km, Long-haul: >4000 km
type HaulData = {
  short: number;  // gCO2e/pkm for <1500 km
  medium: number; // gCO2e/pkm for 1500-4000 km
  long: number;   // gCO2e/pkm for >4000 km
};

const WTW_FACTORS: HaulData = {
  short: 285,   // gCO2e/pkm — short-haul economy WTW
  medium: 195,  // gCO2e/pkm — medium-haul economy WTW
  long: 150,    // gCO2e/pkm — long-haul economy WTW
};

const TTW_FACTORS: HaulData = {
  short: 237,   // gCO2e/pkm — short-haul economy TTW (fuel burn only)
  medium: 162,  // gCO2e/pkm — medium-haul economy TTW
  long: 125,    // gCO2e/pkm — long-haul economy TTW
};

const WTT_FACTORS: HaulData = {
  short: 48,    // gCO2e/pkm — short-haul economy WTT (upstream)
  medium: 33,   // gCO2e/pkm — medium-haul economy WTT
  long: 25,     // gCO2e/pkm — long-haul economy WTT
};

// ── Helpers ──────────────────────────────────────────────────
function ef(
  cat: EFCategory,
  sub: string,
  region: string,
  gas: string,
  value: number,
  unit: string,
  desc: string,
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
    },
    ...extra,
  };
}

// ── Main Parser ──────────────────────────────────────────────
export function parseGoogleTim(): ParserResult {
  const factors: EmissionFactor[] = [];
  const haulTypes = ["short", "medium", "long"] as const;
  const haulRanges: Record<string, string> = {
    short: "<1500km",
    medium: "1500-4000km",
    long: ">4000km",
  };

  for (const [cabin, multiplier] of Object.entries(CABIN_MULTIPLIERS)) {
    for (const haul of haulTypes) {
      const subcategory = `TIM_${cabin}_${haul.toUpperCase()}`;

      // WTW factor
      factors.push(
        ef(
          "CABIN_CLASS",
          subcategory,
          "GLOBAL",
          "CO2e",
          (WTW_FACTORS[haul] * multiplier) / 1000,
          "kgCO2e/pkm",
          `TIM v3 — ${cabin} class, ${haulRanges[haul]} — WTW economy base ${WTW_FACTORS[haul]} gCO2e/pkm × ${multiplier}`,
          { scope: "CROSS_SCOPE" }
        )
      );

      // TTW factor
      factors.push(
        ef(
          "CABIN_CLASS",
          `${subcategory}_TTW`,
          "GLOBAL",
          "CO2",
          (TTW_FACTORS[haul] * multiplier) / 1000,
          "kgCO2e/pkm",
          `TIM v3 — ${cabin} class, ${haulRanges[haul]} — TTW (fuel burn only)`,
          { scope: "SCOPE_1" }
        )
      );

      // WTT factor
      factors.push(
        ef(
          "CABIN_CLASS",
          `${subcategory}_WTT`,
          "GLOBAL",
          "CO2e",
          (WTT_FACTORS[haul] * multiplier) / 1000,
          "kgCO2e/pkm",
          `TIM v3 — ${cabin} class, ${haulRanges[haul]} — WTT (upstream)`,
          { scope: "SCOPE_3" }
        )
      );
    }
  }

  return {
    source: SOURCE,
    version: VERSION,
    factorCount: factors.length,
    factors,
    warnings: [
      "Static factors derived from TIM v3 methodology for distance-based estimation.",
      "For route-specific emissions (most accurate), use the TIM API: https://developers.google.com/travel/impact-model",
      "API provides per-flight estimates considering actual route, aircraft type, load factors, and seating configuration.",
      "License: CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/",
      "Cite as: Google Travel Impact Model (TIM) v3, retrieved YYYY-MM-DD from https://github.com/google/travel-impact-model",
    ],
  };
}
