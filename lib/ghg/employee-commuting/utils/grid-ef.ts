import { POSTCODE_GRID_EF } from "../data/postcode-grid";
import { DEFAULT_GRID_EF } from "../constants";
import { efService } from "@/lib/ghg/ef-service";

export async function getPostcodeGridEF(postcode: string, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["GRID_EF_KG_KWH"];
  if (override !== undefined) return override;

  if (!postcode) {
    const fallbackFactor = await efService.getFactor({ category: "GRID_EF", subcategory: "DEFAULT", region: "GLOBAL" });
    return fallbackFactor?.value ?? DEFAULT_GRID_EF;
  }

  const upper = postcode.trim().toUpperCase();
  const prefix2 = upper.match(/^[A-Z]{2}/)?.[0];
  const prefix1 = upper.match(/^[A-Z]/)?.[0];
  const subcategory = prefix2 || prefix1 || "";

  if (subcategory) {
    const factor = await efService.getFactor({ category: "POSTCODE_GRID", subcategory, region: "UK" });
    if (factor) return factor.value;
  }

  if (prefix2 && POSTCODE_GRID_EF[prefix2] !== undefined) return POSTCODE_GRID_EF[prefix2];
  if (prefix1 && POSTCODE_GRID_EF[prefix1] !== undefined) return POSTCODE_GRID_EF[prefix1];
  return DEFAULT_GRID_EF;
}
