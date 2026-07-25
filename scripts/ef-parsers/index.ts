/**
 * Barrel export for all EF parsers.
 * Each parser returns a ParserResult with normalised EmissionFactor documents.
 */
export { parseNGA2025 } from "./nga-2025";
export { parseDEFRA2025 } from "./defra-2025";
export { parseIPCCAR5 } from "./ipcc-ar5";
export { parseIPCCAR6 } from "./ipcc-ar6";
export { parseEpaWarm } from "./epa-warm";
export { parseUseeio } from "./useeio";
export { parseGoogleTim } from "./google-tim";
export { parseElectricityMaps } from "./electricity-maps";
export type { EmissionFactor, EFSource, EFCategory, EFScope, EFActivityType, ParserResult, EFQueryParams, EFQueryResponse } from "./types";
export { HARDCODED_FALLBACKS, getFallbackFactors } from "./constants";
