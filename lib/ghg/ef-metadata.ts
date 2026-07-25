import type { EFSource, EFCategory } from "../../scripts/ef-parsers/types";

export interface EfMetadata {
  efSource: EFSource;
  efDatasetVersion: string;
  efYear: number;
  efCitation: string;
  efValue: number;
  efUnit: string;
  efCategory: EFCategory;
  isCustomOverride: boolean;
  customOverrideJustification: string;
  noDataAvailable: boolean;
  highUncertainty: boolean;
}

export function buildEfMetadata(overrides: Partial<EfMetadata>): EfMetadata {
  return {
    efSource: overrides.efSource ?? "CUSTOM",
    efDatasetVersion: overrides.efDatasetVersion ?? "",
    efYear: overrides.efYear ?? new Date().getFullYear(),
    efCitation: overrides.efCitation ?? "",
    efValue: overrides.efValue ?? 0,
    efUnit: overrides.efUnit ?? "",
    efCategory: overrides.efCategory ?? "INTENSITY",
    isCustomOverride: overrides.isCustomOverride ?? false,
    customOverrideJustification: overrides.customOverrideJustification ?? "",
    noDataAvailable: overrides.noDataAvailable ?? false,
    highUncertainty: overrides.highUncertainty ?? false,
  };
}

export function isEfComplete(meta: EfMetadata): boolean {
  if (meta.noDataAvailable) return true;
  return meta.efSource !== "CUSTOM" && meta.efValue > 0;
}
