/**
 * POST /api/ghg/calc-preview
 *
 * Shared Live Calculation Preview backend.
 * Accepts any GHG module's inputs + EF overrides, runs the engine,
 * and returns a standardized preview response.
 *
 * Body:
 *   module: string — engine identifier
 *   inputs: Record<string, any> — engine-specific inputs
 *   efOverrides?: Record<string, any> — custom EF overrides from the gateway
 *
 * Response:
 *   {
 *     emissions: number,
 *     unit: "kgCO2e" | "tCO2e",
 *     formula: string,
 *     efSource: string,
 *     efDatasetVersion: string,
 *     efYear: number,
 *     efCitation: string,
 *     efValue: number,
 *     efUnit: string,
 *     breakdown: Record<string, any>,
 *     metadata: Record<string, any>,
 *   }
 */
import { NextResponse } from "next/server";
import { normalizeEfMetadata, extractEfMetadata } from "@/lib/ghg/ef-audit";

// Lazy-load engines to avoid pulling them into client bundles
async function getEngine(module: string) {
  switch (module) {
    case "energy":
      return (await import("@/lib/ghg/energy/orchestrator")).calculateEnergy;
    case "transport":
      return (await import("@/lib/ghg/transportEngine")).calculateTransportModule;
    case "refrigerants":
      return (await import("@/lib/ghg/refrigerantEngine")).calculateRefrigerant;
    case "business-travel":
      return (await import("@/lib/ghg/businessTravelEngine")).calculateBusinessTravel;
    case "purchased-goods":
      return (await import("@/lib/ghg/purchased-goods")).calculatePurchasedGoods;
    case "waste":
      return (await import("@/lib/ghg/wasteEngine")).calculateWaste;
    case "employee-commuting":
      return (await import("@/lib/ghg/employee-commuting")).calculateCommuting;
    case "leased-assets":
      return (await import("@/lib/ghg/leasedAssetsEngine")).calculateLeasedAsset;
    case "franchises":
      return (await import("@/lib/ghg/franchisesEngine")).calculateFranchise;
    case "sold-products":
      return (await import("@/lib/ghg/soldProductsEngine")).calculateSoldProduct;
    case "process-emissions":
      return (await import("@/lib/ghg/process-emissions")).calculateProcessEmissions;
    case "agricultural-emissions":
      return (await import("@/lib/ghg/agricultural-emissions")).calculateAgriculturalEmissions;
    case "mobile-combustion":
      return (await import("@/lib/ghg/mobileCombustionEngine")).calculateMobileCombustion;
    default:
      return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { module, inputs, efOverrides } = body;

    if (!module || !inputs) {
      return NextResponse.json(
        { success: false, message: "module and inputs are required" },
        { status: 400 }
      );
    }

    const engine = await getEngine(module);
    if (!engine) {
      return NextResponse.json(
        { success: false, message: `Unknown module: ${module}` },
        { status: 400 }
      );
    }

    // Inject efOverrides if the engine accepts them
    const engineInput = { ...inputs, efOverrides };
    const result: any = await engine(engineInput);

    // Extract efMetadata from the result
    const rawEf = extractEfMetadata(result, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    // Determine emissions value and unit
    const emissions =
      result.scope1CO2e ??
      result.scope2CO2e ??
      result.scope3CO2e ??
      result.emissionsKgCO2e ??
      result.emissionsScope1 ??
      result.emissionsScope2 ??
      result.totalScope3CO2e ??
      result.totalCO2e ??
      0;

    const isTonnes = module === "waste" || module === "process-emissions";
    const unit = isTonnes ? "tCO2e" : "kgCO2e";

    // Build formula breakdown from the result
    const breakdown: Record<string, any> = {};
    if (result.tierBreakdown) breakdown.tierBreakdown = result.tierBreakdown;
    if (result.metadata) breakdown.metadata = result.metadata;
    if (result.efSummary) breakdown.efSummary = result.efSummary;

    // Extract the primary EF source info
    let efSource = "";
    let efDatasetVersion = "";
    let efYear = 0;
    let efCitation = "";
    let efValue = 0;
    let efUnit = "";

    if (persistedEf && !Array.isArray(persistedEf)) {
      efSource = persistedEf.efSource;
      efDatasetVersion = persistedEf.efDatasetVersion;
      efYear = persistedEf.efYear;
      efCitation = persistedEf.efCitation;
      efValue = persistedEf.efValue;
      efUnit = persistedEf.efUnit;
    } else if (Array.isArray(persistedEf) && persistedEf.length > 0) {
      const primary = persistedEf[0];
      efSource = primary.efSource;
      efDatasetVersion = primary.efDatasetVersion;
      efYear = primary.efYear;
      efCitation = primary.efCitation;
      efValue = primary.efValue;
      efUnit = primary.efUnit;
    }

    // Build formula string
    const formulaParts: string[] = [];
    if (result.tier) formulaParts.push(`Tier: ${result.tier}`);
    if (result.routingCategory) formulaParts.push(`Category: ${result.routingCategory}`);
    if (efValue > 0) formulaParts.push(`EF: ${efValue} ${efUnit}`);
    if (efSource && efSource !== "CUSTOM") formulaParts.push(`Source: ${efSource}`);

    return NextResponse.json({
      success: true,
      emissions,
      unit,
      formula: formulaParts.join(" | ") || "No formula available",
      efSource,
      efDatasetVersion,
      efYear,
      efCitation,
      efValue,
      efUnit,
      efMetadata: persistedEf,
      breakdown,
      metadata: result.metadata ?? {},
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Preview calculation failed",
      },
      { status: 500 }
    );
  }
}
