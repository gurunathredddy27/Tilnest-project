import { EmissionFactor, ParserResult } from "./types";

const SOURCE = "IPCC_AR6" as const;
const VERSION = "2021";
const CITED_URL = "https://www.ipcc.ch/report/ar6/wg1/";
const CITATION =
  "IPCC Sixth Assessment Report (AR6), WG1, Table 7.SM.14";

const AR6_GWPS: Record<string, number> = {
  CO2: 1,
  CH4: 27,
  N2O: 273,
  SF6: 25200,
  "HFC-23": 14800,
  "HFC-32": 675,
  "HFC-125": 3500,
  "HFC-134a": 1530,
  "HFC-143a": 4470,
  "HFC-152a": 124,
  "HFC-227ea": 3220,
  "HFC-236fa": 9810,
  "HFC-245fa": 858,
  "HFC-365mfc": 794,
  "HFC-43-10mee": 1640,
  NF3: 17400,
  CF4: 7390,
  "C2F6": 12400,
  "C3F8": 9040,
  "C4F10": 10200,
  "C5F12": 9210,
  "C6F14": 9440,
  "C7F16": 9860,
  "SF5CF3": 18300,
};

export function parseIPCCAR6(): ParserResult {
  const factors: EmissionFactor[] = Object.entries(AR6_GWPS).map(
    ([gas, gwp]) => ({
      source: SOURCE,
      version: VERSION,
      category: "GWP" as const,
      subcategory: `${gas}_AR6`,
      region: "GLOBAL",
      gas,
      value: gwp,
      unit: "kgCO2e/kg",
      description: `AR6 GWP-100 for ${gas}`,
      isDefault: true,
      isActive: true,
      metadata: {
        publishedYear: 2021,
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
