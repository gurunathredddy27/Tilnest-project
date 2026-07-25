import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import type { ACSHazardDoc, ACSFireInput } from "../../lib/ghg/scenario-analysis/data/acs-data";
import { NGFS_TARGET_SCENARIOS } from "../../lib/ghg/scenario-analysis/data/ngfs-data";
import type { NGFSScenarioName } from "../../lib/ghg/scenario-analysis/data/ngfs-data";

const CSV_PATH = resolve(__dirname, "../../data/ef-sources/acs-fire-ffdi.csv");

function parseCSV(text: string): ACSFireInput[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  const rows: ACSFireInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, j) => { row[h] = vals[j] || ""; });
    const ffdiExtreme = Number(row.ffdiExtremeDays);
    const ffdiCat = Number(row.ffdiCatastrophicDays);
    const fireMonths = Number(row.fireSeasonMonths);
    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (!isNaN(ffdiExtreme) && !isNaN(lat) && !isNaN(lng)) {
      rows.push({
        sa2Code: row.sa2Code || "",
        sa2Name: row.sa2Name || "",
        region: (row.region || "NSW").toUpperCase(),
        latitude: lat,
        longitude: lng,
        ffdiExtremeDays: ffdiExtreme,
        ffdiCatastrophicDays: isNaN(ffdiCat) ? ffdiExtreme * 0.25 : ffdiCat,
        fireSeasonMonths: isNaN(fireMonths) ? 6 : fireMonths,
      });
    }
  }
  return rows;
}

const ACS_SA2_FIRE_DATA: ACSFireInput[] = [
  // NSW — Blue Mountains / Greater Sydney
  { sa2Code: "11301148", sa2Name: "Blue Mountains - North", region: "NSW", latitude: -33.68, longitude: 150.31, ffdiExtremeDays: 18, ffdiCatastrophicDays: 4, fireSeasonMonths: 7 },
  { sa2Code: "11301149", sa2Name: "Blue Mountains - South", region: "NSW", latitude: -33.72, longitude: 150.32, ffdiExtremeDays: 16, ffdiCatastrophicDays: 3, fireSeasonMonths: 7 },
  { sa2Code: "11703134", sa2Name: "Hawkesbury", region: "NSW", latitude: -33.55, longitude: 150.75, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  { sa2Code: "11901162", sa2Name: "Gosford - Terrigal", region: "NSW", latitude: -33.43, longitude: 151.34, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },
  { sa2Code: "10501108", sa2Name: "Byron Bay Hinterland", region: "NSW", latitude: -28.60, longitude: 153.50, ffdiExtremeDays: 8, ffdiCatastrophicDays: 1, fireSeasonMonths: 5 },
  // NSW — Southern Highlands / South Coast
  { sa2Code: "10703153", sa2Name: "Southern Highlands", region: "NSW", latitude: -34.50, longitude: 150.40, ffdiExtremeDays: 15, ffdiCatastrophicDays: 3, fireSeasonMonths: 7 },
  { sa2Code: "10804155", sa2Name: "Shoalhaven", region: "NSW", latitude: -35.00, longitude: 150.60, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  // NSW — Riverina / Western NSW
  { sa2Code: "11001160", sa2Name: "Wagga Wagga", region: "NSW", latitude: -35.11, longitude: 147.37, ffdiExtremeDays: 12, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },
  { sa2Code: "11102165", sa2Name: "Dubbo", region: "NSW", latitude: -32.25, longitude: 148.61, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },

  // VIC — East Gippsland / Alpine
  { sa2Code: "20303106", sa2Name: "East Gippsland", region: "VIC", latitude: -37.50, longitude: 148.00, ffdiExtremeDays: 22, ffdiCatastrophicDays: 5, fireSeasonMonths: 8 },
  { sa2Code: "20303107", sa2Name: "Alpine Resorts", region: "VIC", latitude: -36.80, longitude: 147.00, ffdiExtremeDays: 20, ffdiCatastrophicDays: 4, fireSeasonMonths: 8 },
  // VIC — Yarra Ranges / Dandenong
  { sa2Code: "20501106", sa2Name: "Yarra Ranges", region: "VIC", latitude: -37.70, longitude: 145.60, ffdiExtremeDays: 16, ffdiCatastrophicDays: 3, fireSeasonMonths: 7 },
  { sa2Code: "20601120", sa2Name: "Dandenong Ranges", region: "VIC", latitude: -37.85, longitude: 145.35, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 7 },
  // VIC — Grampians / Wimmera
  { sa2Code: "20102101", sa2Name: "Grampians", region: "VIC", latitude: -37.20, longitude: 142.50, ffdiExtremeDays: 18, ffdiCatastrophicDays: 4, fireSeasonMonths: 7 },
  // VIC — Greater Melbourne fringe
  { sa2Code: "20703130", sa2Name: "Melbourne - Outer East", region: "VIC", latitude: -37.80, longitude: 145.30, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },

  // QLD — Lockyer Valley / Scenic Rim
  { sa2Code: "30901120", sa2Name: "Lockyer Valley", region: "QLD", latitude: -27.55, longitude: 152.30, ffdiExtremeDays: 12, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },
  { sa2Code: "31003131", sa2Name: "Scenic Rim", region: "QLD", latitude: -28.00, longitude: 152.80, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 5 },
  // QLD — Darling Downs / Granite Belt
  { sa2Code: "31104140", sa2Name: "Toowoomba", region: "QLD", latitude: -27.56, longitude: 151.95, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 5 },
  // QLD — Cape York / Far North
  { sa2Code: "31902170", sa2Name: "Cape York", region: "QLD", latitude: -14.00, longitude: 143.00, ffdiExtremeDays: 8, ffdiCatastrophicDays: 1, fireSeasonMonths: 5 },

  // WA — South-West (Margaret River, Augusta)
  { sa2Code: "51002106", sa2Name: "Margaret River", region: "WA", latitude: -33.95, longitude: 115.07, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  { sa2Code: "51002107", sa2Name: "Augusta", region: "WA", latitude: -34.32, longitude: 115.16, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  // WA — Perth Hills (Swan Valley, Kalamunda)
  { sa2Code: "50102102", sa2Name: "Perth Hills", region: "WA", latitude: -31.95, longitude: 116.10, ffdiExtremeDays: 12, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },
  // WA — Kimberley / Pilbara
  { sa2Code: "51701115", sa2Name: "Kimberley", region: "WA", latitude: -17.00, longitude: 125.00, ffdiExtremeDays: 16, ffdiCatastrophicDays: 4, fireSeasonMonths: 7 },
  { sa2Code: "51601112", sa2Name: "Pilbara", region: "WA", latitude: -22.00, longitude: 119.00, ffdiExtremeDays: 18, ffdiCatastrophicDays: 4, fireSeasonMonths: 7 },

  // SA — Adelaide Hills / Mount Lofty
  { sa2Code: "40203108", sa2Name: "Adelaide Hills", region: "SA", latitude: -34.90, longitude: 138.70, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  { sa2Code: "40304110", sa2Name: "Mount Lofty Ranges", region: "SA", latitude: -34.75, longitude: 138.90, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  // SA — Eyre Peninsula
  { sa2Code: "40401112", sa2Name: "Eyre Peninsula", region: "SA", latitude: -33.50, longitude: 136.00, ffdiExtremeDays: 16, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },

  // TAS — Central Highlands / Wild Rivers
  { sa2Code: "60102101", sa2Name: "Central Highlands (TAS)", region: "TAS", latitude: -42.00, longitude: 146.50, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 5 },
  { sa2Code: "60303104", sa2Name: "West Coast (TAS)", region: "TAS", latitude: -42.00, longitude: 145.50, ffdiExtremeDays: 8, ffdiCatastrophicDays: 1, fireSeasonMonths: 5 },
  // TAS — Hobart (Mount Wellington)
  { sa2Code: "60202103", sa2Name: "Hobart - Surrounds", region: "TAS", latitude: -42.93, longitude: 147.33, ffdiExtremeDays: 8, ffdiCatastrophicDays: 1, fireSeasonMonths: 5 },

  // NT — Darwin rural / Top End
  { sa2Code: "70201101", sa2Name: "Darwin Rural", region: "NT", latitude: -12.70, longitude: 130.80, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 5 },
  { sa2Code: "70301103", sa2Name: "Katherine", region: "NT", latitude: -14.46, longitude: 132.27, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 5 },
  // NT — Alice Springs / Central
  { sa2Code: "70401105", sa2Name: "Alice Springs", region: "NT", latitude: -23.70, longitude: 133.88, ffdiExtremeDays: 20, ffdiCatastrophicDays: 5, fireSeasonMonths: 6 },

  // ACT — Namadgi / Canberra surround
  { sa2Code: "80103101", sa2Name: "Namadgi", region: "ACT", latitude: -35.60, longitude: 148.95, ffdiExtremeDays: 14, ffdiCatastrophicDays: 3, fireSeasonMonths: 6 },
  { sa2Code: "80103102", sa2Name: "Canberra - Weston Creek", region: "ACT", latitude: -35.34, longitude: 149.05, ffdiExtremeDays: 10, ffdiCatastrophicDays: 2, fireSeasonMonths: 6 },
];

export function parseACSFireCSV(): ACSFireInput[] {
  try {
    if (existsSync(CSV_PATH)) {
      const text = readFileSync(CSV_PATH, "utf-8");
      const parsed = parseCSV(text);
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // Fall through to hardcoded data
  }
  return [];
}

export function getHardcodedACSFireData(): ACSFireInput[] {
  return ACS_SA2_FIRE_DATA;
}

export function ffdiToBaseProbability(
  ffdiExtremeDays: number,
  ffdiCatastrophicDays: number,
  scenarioId: string,
  year: number
): number {
  const totalHighDangerDays = ffdiExtremeDays + ffdiCatastrophicDays;
  let multiplier = 1.0;
  if (scenarioId.includes("NET_ZERO")) {
    if (year >= 2050) multiplier = 1.3;
    else if (year >= 2040) multiplier = 1.2;
    else multiplier = 1.1;
  } else if (scenarioId.includes("DELAYED")) {
    if (year >= 2050) multiplier = 1.45;
    else if (year >= 2040) multiplier = 1.3;
    else multiplier = 1.15;
  } else if (scenarioId.includes("CURRENT_POLICIES")) {
    if (year >= 2050) multiplier = 1.6;
    else if (year >= 2040) multiplier = 1.4;
    else multiplier = 1.2;
  } else if (scenarioId.includes("NDCS")) {
    if (year >= 2050) multiplier = 1.4;
    else if (year >= 2040) multiplier = 1.25;
    else multiplier = 1.1;
  } else if (scenarioId.includes("BELOW_2C")) {
    if (year >= 2050) multiplier = 1.25;
    else if (year >= 2040) multiplier = 1.15;
    else multiplier = 1.05;
  }
  const raw = (totalHighDangerDays / 365) * multiplier;
  return Math.min(1.0, Math.max(0.0005, raw));
}

export function ffdiToIntensityMultiplier(scenarioId: string, year: number): number {
  let base = 1.0;
  if (scenarioId.includes("NET_ZERO") || scenarioId.includes("BELOW_2C")) {
    base = year >= 2050 ? 1.2 : year >= 2040 ? 1.15 : 1.1;
  } else if (scenarioId.includes("DELAYED") || scenarioId.includes("NDCS")) {
    base = year >= 2050 ? 1.35 : year >= 2040 ? 1.25 : 1.15;
  } else {
    base = year >= 2050 ? 1.45 : year >= 2040 ? 1.3 : 1.2;
  }
  return base;
}

export function ffdiToInterruptionDays(
  ffdiExtremeDays: number,
  ffdiCatastrophicDays: number
): number {
  return Math.round(ffdiCatastrophicDays * 2 + ffdiExtremeDays * 0.5 + 3);
}

export function fireInputToACSHazardDoc(
  input: ACSFireInput,
  scenarioId: string,
  year: number
): ACSHazardDoc {
  return {
    region: input.region,
    peril: "BUSHFIRE" as any,
    scenario: scenarioId,
    year,
    baseProbability: ffdiToBaseProbability(input.ffdiExtremeDays, input.ffdiCatastrophicDays, scenarioId, year),
    intensityMultiplier: ffdiToIntensityMultiplier(scenarioId, year),
    expectedDaysInterruption: ffdiToInterruptionDays(input.ffdiExtremeDays, input.ffdiCatastrophicDays),
    sa2Code: input.sa2Code,
    sa2Name: input.sa2Name,
    latitude: input.latitude,
    longitude: input.longitude,
    ffdiExtremeDays: input.ffdiExtremeDays,
    ffdiCatastrophicDays: input.ffdiCatastrophicDays,
    source: "ACS_HARDCODED",
    updatedAt: new Date(),
  };
}

export function produceACSFireDocs(
  csvInputs?: ACSFireInput[]
): ACSHazardDoc[] {
  const inputs = csvInputs && csvInputs.length > 0 ? csvInputs : getHardcodedACSFireData();
  const docs: ACSHazardDoc[] = [];
  const scenarios = NGFS_TARGET_SCENARIOS as unknown as string[];
  const years = [2030, 2040, 2050];

  for (const input of inputs) {
    for (const scenarioId of scenarios) {
      for (const year of years) {
        docs.push(fireInputToACSHazardDoc(input, scenarioId, year));
      }
    }
  }
  return docs;
}
