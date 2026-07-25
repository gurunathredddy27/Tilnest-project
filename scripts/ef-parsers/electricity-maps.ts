/**
 * Parser for Electricity Maps (formerly CO2-Signal) grid emissions data.
 * Source: https://www.electricitymaps.com/
 *
 * Electricity Maps is an API-based service. This parser seeds the static
 * IPCC AR5 lifecycle emission factors that Electricity Maps uses as their
 * global default for most grids, plus regional factors for US (eGRID) and
 * EU (EU-ETS) where Electricity Maps publishes higher-granularity data.
 *
 * The API endpoint is: GET https://api.electricitymaps.com/v3/carbon-intensity/latest?zone={zone}
 * Authentication: Bearer token in X-Barcode header.
 *
 * This parser provides the static factor baseline; for real-time lookups,
 * the API should be called directly at runtime.
 */
import type {
  EFSource,
  EFCategory,
  EmissionFactor,
  ParserResult,
} from "./types";

const SOURCE: EFSource = "ELECTRICITY_MAPS";
const VERSION = "2025";
const PUBLISHED_YEAR = 2025;
const CITED_URL = "https://www.electricitymaps.com/";
const CITATION =
  "Electricity Maps — Real-time Grid Emissions Data (IPCC AR5 lifecycle defaults + eGRID/EU-ETS regional factors)";

// ── IPCC AR5 lifecycle emission factors by technology ────────
// Source: IPCC AR5 WG1 Chapter 7 Supplemental Table 7.9
// Units: gCO2eq/kWh (lifecycle = cradle-to-grave)
const IPCC_TECHNOLOGY_EFS: Array<{
  technology: string;
  lifecycle: number;
  direct: number;
}> = [
  { technology: "coal", lifecycle: 820, direct: 900 },
  { technology: "gas", lifecycle: 490, direct: 430 },
  { technology: "oil", lifecycle: 650, direct: 650 },
  { technology: "biomass", lifecycle: 230, direct: 38 },
  { technology: "nuclear", lifecycle: 12, direct: 0 },
  { technology: "wind_onshore", lifecycle: 11, direct: 0 },
  { technology: "wind_offshore", lifecycle: 12, direct: 0 },
  { technology: "solar_pv", lifecycle: 41, direct: 0 },
  { technology: "solar_thermal", lifecycle: 27, direct: 0 },
  { technology: "hydro", lifecycle: 24, direct: 0 },
  { technology: "geothermal", lifecycle: 38, direct: 15 },
  { technology: "marine", lifecycle: 14, direct: 0 },
];

// ── Regional grid average carbon intensity ───────────────────
// Sources: eGRID 2024 (US), EU-ETS/ENTSO-E 2024 (EU), IEA 2024 (others)
const REGIONAL_GRID_EF: Array<{
  zone: string;
  region: string;
  lifecycleCI: number;
  directCI: number;
  source: string;
}> = [
  // US eGRID subregions (gCO2eq/kWh, lifecycle)
  { zone: "US-NW-PACW", region: "US-PACW", lifecycleCI: 290, directCI: 260, source: "eGRID 2024" },
  { zone: "US-NW-PACE", region: "US-PACE", lifecycleCI: 590, directCI: 540, source: "eGRID 2024" },
  { zone: "US-CA-CISO", region: "US-CISO", lifecycleCI: 210, directCI: 190, source: "eGRID 2024" },
  { zone: "US-SW-GRIS", region: "US-GRIS", lifecycleCI: 430, directCI: 390, source: "eGRID 2024" },
  { zone: "US-SW-WECC", region: "US-WECC", lifecycleCI: 350, directCI: 310, source: "eGRID 2024" },
  { zone: "US-MIDA-PJM", region: "US-PJM", lifecycleCI: 380, directCI: 340, source: "eGRID 2024" },
  { zone: "US-MW-MISO", region: "US-MISO", lifecycleCI: 430, directCI: 390, source: "eGRID 2024" },
  { zone: "US-CENT-SPP", region: "US-SPP", lifecycleCI: 410, directCI: 370, source: "eGRID 2024" },
  { zone: "US-SE-SERC", region: "US-SERC", lifecycleCI: 450, directCI: 410, source: "eGRID 2024" },
  { zone: "US-NE-NPCC", region: "US-NPCC", lifecycleCI: 250, directCI: 220, source: "eGRID 2024" },
  { zone: "US-TEX-ERCO", region: "US-ERCO", lifecycleCI: 440, directCI: 400, source: "eGRID 2024" },
  { zone: "US-FL-FLA", region: "US-FLA", lifecycleCI: 400, directCI: 360, source: "eGRID 2024" },

  // EU zones (gCO2eq/kWh, lifecycle)
  { zone: "DE", region: "DE", lifecycleCI: 350, directCI: 310, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "FR", region: "FR", lifecycleCI: 55, directCI: 50, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "GB", region: "GB", lifecycleCI: 220, directCI: 190, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "ES", region: "ES", lifecycleCI: 200, directCI: 170, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "IT", region: "IT", lifecycleCI: 330, directCI: 300, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "NL", region: "NL", lifecycleCI: 360, directCI: 320, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "PL", region: "PL", lifecycleCI: 620, directCI: 570, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "SE", region: "SE", lifecycleCI: 13, directCI: 5, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "NO", region: "NO", lifecycleCI: 10, directCI: 3, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "FI", region: "FI", lifecycleCI: 180, directCI: 150, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "DK", region: "DK", lifecycleCI: 130, directCI: 100, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "AT", region: "AT", lifecycleCI: 120, directCI: 100, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "CH", region: "CH", lifecycleCI: 25, directCI: 15, source: "Swiss grid 2024" },
  { zone: "BE", region: "BE", lifecycleCI: 150, directCI: 120, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "PT", region: "PT", lifecycleCI: 170, directCI: 140, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "IE", region: "IE", lifecycleCI: 300, directCI: 270, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "CZ", region: "CZ", lifecycleCI: 450, directCI: 410, source: "EU-ETS/ENTSO-E 2024" },
  { zone: "RO", region: "RO", lifecycleCI: 280, directCI: 240, source: "EU-ETS/ENTSO-E 2024" },

  // Asia-Pacific
  { zone: "AU-NSW", region: "AU-NSW", lifecycleCI: 660, directCI: 610, source: "AEMO 2024" },
  { zone: "AU-VIC", region: "AU-VIC", lifecycleCI: 850, directCI: 790, source: "AEMO 2024" },
  { zone: "AU-QLD", region: "AU-QLD", lifecycleCI: 720, directCI: 670, source: "AEMO 2024" },
  { zone: "AU-SA", region: "AU-SA", lifecycleCI: 450, directCI: 400, source: "AEMO 2024" },
  { zone: "AU-WA", region: "AU-WA", lifecycleCI: 550, directCI: 500, source: "AEMO 2024" },
  { zone: "AU-TAS", region: "AU-TAS", lifecycleCI: 150, directCI: 10, source: "AEMO 2024" },
  { zone: "JP", region: "JP", lifecycleCI: 470, directCI: 420, source: "IEA 2024" },
  { zone: "KR", region: "KR", lifecycleCI: 420, directCI: 380, source: "IEA 2024" },
  { zone: "IN", region: "IN", lifecycleCI: 700, directCI: 650, source: "IEA 2024" },
  { zone: "CN", region: "CN", lifecycleCI: 560, directCI: 510, source: "IEA 2024" },

  // Other
  { zone: "CA", region: "CA", lifecycleCI: 120, directCI: 80, source: "IEA 2024" },
  { zone: "BR", region: "BR", lifecycleCI: 75, directCI: 30, source: "IEA 2024" },
  { zone: "ZA", region: "ZA", lifecycleCI: 900, directCI: 850, source: "IEA 2024" },
  { zone: "NZ", region: "NZ", lifecycleCI: 110, directCI: 80, source: "IEA 2024" },
  { zone: "MX", region: "MX", lifecycleCI: 430, directCI: 390, source: "IEA 2024" },
  { zone: "TR", region: "TR", lifecycleCI: 480, directCI: 440, source: "IEA 2024" },
  { zone: "RU", region: "RU", lifecycleCI: 350, directCI: 310, source: "IEA 2024" },
  { zone: "GLOBAL", region: "GLOBAL", lifecycleCI: 475, directCI: 430, source: "IEA 2024 weighted average" },
];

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
export function parseElectricityMaps(): ParserResult {
  const factors: EmissionFactor[] = [];

  // Technology-specific lifecycle EFs
  for (const tech of IPCC_TECHNOLOGY_EFS) {
    factors.push(
      ef(
        "GRID_EF",
        `EM_TECH_LIFECYCLE_${tech.technology.toUpperCase()}`,
        "GLOBAL",
        "CO2e",
        tech.lifecycle / 1000,
        "kgCO2e/kWh",
        `Electricity Maps — IPCC AR5 lifecycle EF — ${tech.lifecycle} gCO2eq/kWh — ${tech.technology}`
      )
    );
    factors.push(
      ef(
        "GRID_EF",
        `EM_TECH_DIRECT_${tech.technology.toUpperCase()}`,
        "GLOBAL",
        "CO2e",
        tech.direct / 1000,
        "kgCO2e/kWh",
        `Electricity Maps — IPCC AR5 direct EF — ${tech.direct} gCO2eq/kWh — ${tech.technology}`
      )
    );
  }

  // Regional grid average carbon intensity (lifecycle)
  for (const zone of REGIONAL_GRID_EF) {
    factors.push(
      ef(
        "GRID_EF",
        `EM_ZONE_${zone.zone.toUpperCase()}`,
        zone.region,
        "CO2e",
        zone.lifecycleCI / 1000,
        "kgCO2e/kWh",
        `Electricity Maps — ${zone.zone} lifecycle CI — ${zone.lifecycleCI} gCO2eq/kWh (${zone.source})`
      )
    );
    factors.push(
      ef(
        "GRID_EF",
        `EM_ZONE_DIRECT_${zone.zone.toUpperCase()}`,
        zone.region,
        "CO2e",
        zone.directCI / 1000,
        "kgCO2e/kWh",
        `Electricity Maps — ${zone.zone} direct CI — ${zone.directCI} gCO2eq/kWh (${zone.source})`
      )
    );
  }

  return {
    source: SOURCE,
    version: VERSION,
    factorCount: factors.length,
    factors,
    warnings: [
      "Static factors seeded from IPCC AR5 defaults + eGRID/EU-ETS regional data.",
      "For real-time carbon intensity, use the Electricity Maps API: GET https://api.electricitymaps.com/v3/carbon-intensity/latest?zone={zone}",
      "API requires authentication token from support@electricitymaps.com.",
      "Rate limit: 1000 requests/day on free tier.",
    ],
  };
}
