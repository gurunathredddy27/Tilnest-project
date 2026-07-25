import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import type { ACSHazardDoc, ACSFloodInput } from "../../lib/ghg/scenario-analysis/data/acs-data";
import { NGFS_TARGET_SCENARIOS } from "../../lib/ghg/scenario-analysis/data/ngfs-data";
import type { NGFSScenarioName } from "../../lib/ghg/scenario-analysis/data/ngfs-data";

const CSV_PATH = resolve(__dirname, "../../data/ef-sources/acs-flood-hazard.csv");

function parseCSV(text: string): ACSFloodInput[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  const rows: ACSFloodInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, j) => { row[h] = vals[j] || ""; });
    const aep05 = Number(row.aep05);
    const aep02 = Number(row.aep02);
    const aep01 = Number(row.aep01);
    const floodDepthM = Number(row.floodDepthM);
    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (!isNaN(aep01) && !isNaN(lat) && !isNaN(lng)) {
      rows.push({
        sa2Code: row.sa2Code || "",
        sa2Name: row.sa2Name || "",
        region: (row.region || "NSW").toUpperCase(),
        latitude: lat,
        longitude: lng,
        aep05: isNaN(aep05) ? aep01 * 0.6 : aep05,
        aep02: isNaN(aep02) ? aep01 * 0.8 : aep02,
        aep01,
        floodDepthM: isNaN(floodDepthM) ? 1.0 : floodDepthM,
      });
    }
  }
  return rows;
}

const ACS_SA2_FLOOD_DATA: ACSFloodInput[] = [
  // NSW — Northern Rivers (Lismore, Ballina, Byron)
  { sa2Code: "10501110", sa2Name: "Lismore", region: "NSW", latitude: -28.81, longitude: 153.28, aep05: 0.12, aep02: 0.08, aep01: 0.05, floodDepthM: 3.5 },
  { sa2Code: "10501109", sa2Name: "Ballina", region: "NSW", latitude: -28.87, longitude: 153.57, aep05: 0.10, aep02: 0.06, aep01: 0.04, floodDepthM: 2.5 },
  { sa2Code: "10501108", sa2Name: "Byron Bay", region: "NSW", latitude: -28.65, longitude: 153.61, aep05: 0.08, aep02: 0.05, aep01: 0.03, floodDepthM: 1.5 },
  // NSW — Hawkesbury-Nepean (Richmond, Windsor, Penrith)
  { sa2Code: "11301148", sa2Name: "Richmond (NSW) - Clarendon", region: "NSW", latitude: -33.60, longitude: 150.75, aep05: 0.10, aep02: 0.07, aep01: 0.05, floodDepthM: 4.0 },
  { sa2Code: "11301147", sa2Name: "Windsor (NSW)", region: "NSW", latitude: -33.61, longitude: 150.82, aep05: 0.09, aep02: 0.06, aep01: 0.04, floodDepthM: 3.0 },
  { sa2Code: "11301144", sa2Name: "Penrith", region: "NSW", latitude: -33.75, longitude: 150.69, aep05: 0.07, aep02: 0.05, aep01: 0.03, floodDepthM: 2.0 },
  // NSW — Sydney Metro (Parramatta, Chatswood)
  { sa2Code: "11703133", sa2Name: "Parramatta - Rosehill", region: "NSW", latitude: -33.82, longitude: 151.01, aep05: 0.05, aep02: 0.03, aep01: 0.02, floodDepthM: 1.2 },
  { sa2Code: "11703134", sa2Name: "Parramatta - South", region: "NSW", latitude: -33.84, longitude: 151.03, aep05: 0.05, aep02: 0.03, aep01: 0.02, floodDepthM: 1.0 },
  { sa2Code: "11901162", sa2Name: "Chatswood (NSW) - Lane Cove", region: "NSW", latitude: -33.80, longitude: 151.18, aep05: 0.03, aep02: 0.02, aep01: 0.01, floodDepthM: 0.8 },
  // NSW — Newcastle/Hunter
  { sa2Code: "10602137", sa2Name: "Newcastle", region: "NSW", latitude: -32.93, longitude: 151.78, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 1.8 },
  { sa2Code: "10602138", sa2Name: "Maitland", region: "NSW", latitude: -32.73, longitude: 151.55, aep05: 0.09, aep02: 0.06, aep01: 0.04, floodDepthM: 2.5 },
  // NSW — Wollongong
  { sa2Code: "10703153", sa2Name: "Wollongong", region: "NSW", latitude: -34.43, longitude: 150.89, aep05: 0.05, aep02: 0.03, aep01: 0.02, floodDepthM: 1.0 },

  // QLD — Brisbane River (Brisbane City, Ipswich, Logan)
  { sa2Code: "30501109", sa2Name: "Brisbane City", region: "QLD", latitude: -27.47, longitude: 153.03, aep05: 0.08, aep02: 0.05, aep01: 0.03, floodDepthM: 2.5 },
  { sa2Code: "30501110", sa2Name: "Fortitude Valley", region: "QLD", latitude: -27.46, longitude: 153.04, aep05: 0.08, aep02: 0.05, aep01: 0.03, floodDepthM: 2.0 },
  { sa2Code: "30901120", sa2Name: "Ipswich (QLD)", region: "QLD", latitude: -27.62, longitude: 152.76, aep05: 0.12, aep02: 0.08, aep01: 0.05, floodDepthM: 4.0 },
  { sa2Code: "30901121", sa2Name: "Logan - Beenleigh", region: "QLD", latitude: -27.72, longitude: 153.20, aep05: 0.07, aep02: 0.05, aep01: 0.03, floodDepthM: 1.8 },
  // QLD — Gold Coast
  { sa2Code: "31003131", sa2Name: "Southport (QLD)", region: "QLD", latitude: -27.97, longitude: 153.41, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 1.5 },
  { sa2Code: "31003132", sa2Name: "Surfers Paradise", region: "QLD", latitude: -28.00, longitude: 153.43, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 1.2 },
  // QLD — Sunshine Coast
  { sa2Code: "31104140", sa2Name: "Maroochydore", region: "QLD", latitude: -26.65, longitude: 153.09, aep05: 0.07, aep02: 0.05, aep01: 0.03, floodDepthM: 1.5 },
  // QLD — Townsville
  { sa2Code: "31801160", sa2Name: "Townsville", region: "QLD", latitude: -19.26, longitude: 146.82, aep05: 0.10, aep02: 0.07, aep01: 0.04, floodDepthM: 2.0 },
  // QLD — Cairns
  { sa2Code: "31902170", sa2Name: "Cairns", region: "QLD", latitude: -16.92, longitude: 145.77, aep05: 0.11, aep02: 0.07, aep01: 0.045, floodDepthM: 2.2 },

  // VIC — Melbourne (Maribyrnong, Yarra, Dandenong)
  { sa2Code: "20601120", sa2Name: "Maribyrnong", region: "VIC", latitude: -37.77, longitude: 144.89, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 2.0 },
  { sa2Code: "20601121", sa2Name: "Footscray", region: "VIC", latitude: -37.80, longitude: 144.90, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 1.5 },
  { sa2Code: "20703130", sa2Name: "Dandenong", region: "VIC", latitude: -37.98, longitude: 145.21, aep05: 0.05, aep02: 0.03, aep01: 0.02, floodDepthM: 1.2 },
  { sa2Code: "20501106", sa2Name: "Kew - Balwyn", region: "VIC", latitude: -37.81, longitude: 145.05, aep05: 0.04, aep02: 0.025, aep01: 0.015, floodDepthM: 1.0 },
  // VIC — Regional
  { sa2Code: "20202104", sa2Name: "Shepparton", region: "VIC", latitude: -36.38, longitude: 145.40, aep05: 0.10, aep02: 0.07, aep01: 0.04, floodDepthM: 3.0 },
  { sa2Code: "20201102", sa2Name: "Echuca", region: "VIC", latitude: -36.13, longitude: 144.75, aep05: 0.09, aep02: 0.06, aep01: 0.04, floodDepthM: 3.5 },
  { sa2Code: "20102101", sa2Name: "Mildura", region: "VIC", latitude: -34.18, longitude: 142.16, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 2.0 },

  // TAS — Launceston (Tamar River)
  { sa2Code: "60303104", sa2Name: "Launceston", region: "TAS", latitude: -41.44, longitude: 147.14, aep05: 0.06, aep02: 0.04, aep01: 0.025, floodDepthM: 2.0 },
  // TAS — Hobart (Derwent River)
  { sa2Code: "60102101", sa2Name: "Hobart", region: "TAS", latitude: -42.88, longitude: 147.33, aep05: 0.04, aep02: 0.025, aep01: 0.015, floodDepthM: 1.0 },

  // WA — Perth (Swan River)
  { sa2Code: "50102102", sa2Name: "Perth City", region: "WA", latitude: -31.95, longitude: 115.86, aep05: 0.04, aep02: 0.025, aep01: 0.015, floodDepthM: 1.0 },
  { sa2Code: "50203104", sa2Name: "Fremantle", region: "WA", latitude: -32.06, longitude: 115.75, aep05: 0.03, aep02: 0.02, aep01: 0.01, floodDepthM: 0.8 },
  // WA — Regional
  { sa2Code: "51201108", sa2Name: "Geraldton", region: "WA", latitude: -28.77, longitude: 114.61, aep05: 0.05, aep02: 0.03, aep01: 0.02, floodDepthM: 1.2 },
  { sa2Code: "51701115", sa2Name: "Broome", region: "WA", latitude: -17.96, longitude: 122.24, aep05: 0.08, aep02: 0.05, aep01: 0.03, floodDepthM: 1.5 },

  // SA — Adelaide (Torrens River, Port Adelaide)
  { sa2Code: "40203108", sa2Name: "Adelaide City", region: "SA", latitude: -34.93, longitude: 138.60, aep05: 0.03, aep02: 0.02, aep01: 0.01, floodDepthM: 0.8 },
  { sa2Code: "40101101", sa2Name: "Port Adelaide", region: "SA", latitude: -34.85, longitude: 138.50, aep05: 0.04, aep02: 0.025, aep01: 0.015, floodDepthM: 1.0 },

  // NT — Darwin
  { sa2Code: "70201101", sa2Name: "Darwin City", region: "NT", latitude: -12.46, longitude: 130.84, aep05: 0.10, aep02: 0.07, aep01: 0.04, floodDepthM: 1.5 },
  { sa2Code: "70201102", sa2Name: "Palmerston", region: "NT", latitude: -12.49, longitude: 130.98, aep05: 0.08, aep02: 0.05, aep01: 0.03, floodDepthM: 1.2 },

  // ACT — Canberra
  { sa2Code: "80103101", sa2Name: "Canberra Central", region: "ACT", latitude: -35.28, longitude: 149.13, aep05: 0.03, aep02: 0.02, aep01: 0.01, floodDepthM: 0.8 },
];

export function parseACSFloodCSV(): ACSFloodInput[] {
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

export function getHardcodedACSFloodData(): ACSFloodInput[] {
  return ACS_SA2_FLOOD_DATA;
}

export function floodAEPToBaseProbability(aep01: number, scenarioId: string, year: number): number {
  let multiplier = 1.0;
  if (scenarioId.includes("NET_ZERO")) {
    if (year >= 2050) multiplier = 1.4;
    else if (year >= 2040) multiplier = 1.3;
    else multiplier = 1.15;
  } else if (scenarioId.includes("DELAYED")) {
    if (year >= 2050) multiplier = 1.5;
    else if (year >= 2040) multiplier = 1.35;
    else multiplier = 1.2;
  } else if (scenarioId.includes("CURRENT_POLICIES")) {
    if (year >= 2050) multiplier = 1.6;
    else if (year >= 2040) multiplier = 1.4;
    else multiplier = 1.2;
  } else if (scenarioId.includes("NDCS")) {
    if (year >= 2050) multiplier = 1.45;
    else if (year >= 2040) multiplier = 1.3;
    else multiplier = 1.15;
  } else if (scenarioId.includes("BELOW_2C")) {
    if (year >= 2050) multiplier = 1.35;
    else if (year >= 2040) multiplier = 1.25;
    else multiplier = 1.1;
  }
  return Math.min(1.0, Math.max(0.001, aep01 * multiplier));
}

export function floodInputToACSHazardDoc(
  input: ACSFloodInput,
  scenarioId: string,
  year: number
): ACSHazardDoc {
  const baseProbability = floodAEPToBaseProbability(input.aep01, scenarioId, year);
  return {
    region: input.region,
    peril: "FLOOD" as any,
    scenario: scenarioId,
    year,
    baseProbability,
    intensityMultiplier: floodAEPToBaseProbability(1.0, scenarioId, year),
    expectedDaysInterruption: Math.round(input.floodDepthM * 5 + 5),
    sa2Code: input.sa2Code,
    sa2Name: input.sa2Name,
    latitude: input.latitude,
    longitude: input.longitude,
    floodDepthM: input.floodDepthM,
    floodAEPCategory: input.aep01 >= 0.04 ? "HIGH" : input.aep01 >= 0.02 ? "MEDIUM" : "LOW",
    source: "ACS_HARDCODED",
    updatedAt: new Date(),
  };
}

export function produceACSFloodDocs(
  csvInputs?: ACSFloodInput[]
): ACSHazardDoc[] {
  const inputs = csvInputs && csvInputs.length > 0 ? csvInputs : getHardcodedACSFloodData();
  const docs: ACSHazardDoc[] = [];
  const scenarios = NGFS_TARGET_SCENARIOS as unknown as string[];
  const years = [2030, 2040, 2050];

  for (const input of inputs) {
    for (const scenarioId of scenarios) {
      for (const year of years) {
        docs.push(floodInputToACSHazardDoc(input, scenarioId, year));
      }
    }
  }
  return docs;
}
