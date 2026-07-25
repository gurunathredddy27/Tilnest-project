import { EmissionFactor, ParserResult } from "./types";

const SOURCE = "IPCC_AR5" as const;
const VERSION = "2014";
const CITED_URL = "https://www.ipcc.ch/report/ar5/wg1/";
const CITATION =
  "IPCC Fifth Assessment Report (AR5), WG1, Table 8.A.1";

const AR5_GWPS: Record<string, number> = {
  CO2: 1,
  CH4: 28,
  N2O: 265,
  SF6: 23500,
  "HFC-23": 14800,
  "HFC-32": 675,
  "HFC-125": 3500,
  "HFC-134a": 1430,
  "HFC-143a": 4470,
  "HFC-152a": 124,
  "HFC-227ea": 3220,
  "HFC-236fa": 9810,
  "HFC-245fa": 858,
  "HFC-365mfc": 794,
  "HFC-43-10mee": 1640,
  NF3: 17200,
  CF4: 7390,
  "C2F6": 12200,
  "C3F8": 8900,
  "C4F10": 10000,
  "C5F12": 9100,
  "C6F14": 9300,
  "C7F16": 9700,
  "SF5CF3": 17700,
};

export function parseIPCCAR5(): ParserResult {
  const factors: EmissionFactor[] = Object.entries(AR5_GWPS).map(
    ([gas, gwp]) => ({
      source: SOURCE,
      version: VERSION,
      category: "GWP" as const,
      subcategory: `${gas}_AR5`,
      region: "GLOBAL",
      gas,
      value: gwp,
      unit: "kgCO2e/kg",
      description: `AR5 GWP-100 for ${gas}`,
      isDefault: true,
      isActive: true,
      metadata: {
        publishedYear: 2014,
        url: CITED_URL,
        citation: CITATION,
      },
    })
  );

  return {
    source: SOURCE,
    version: VERSION,
    factorCount: factors.length,
    factors,
    warnings: [],
  };
}
