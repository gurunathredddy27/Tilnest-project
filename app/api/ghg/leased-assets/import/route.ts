import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateLeasedAsset } from "@/lib/ghg/leasedAssetsEngine";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ success: false, message: "CSV must have a header row and at least one data row" }, { status: 400 });
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    await client.connect();
    const db = client.db("tilnest");

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const vals = rows[i].split(",").map((v) => v.trim());
        const g = (col: string) => { const idx = headers.indexOf(col); return idx >= 0 ? vals[idx] || "" : ""; };
        const gn = (col: string) => { const v = g(col); return v ? parseFloat(v) : undefined; };
        const gb = (col: string) => { const v = g(col).toLowerCase(); return v === "true" || v === "yes" || v === "1"; };

        const assetCategory = g("assetcategory") || "REAL_ESTATE";
        const tier = g("tier") || "TIER_2";

        const input: any = {
          controlMethod: g("controlmethod") || "FINANCIAL_CONTROL",
          assetDirection: g("assetdirection") || "UPSTREAM",
          leaseType: g("leasetype") || undefined,
          hasOperationalControl: g("hasoperationalcontrol") ? gb("hasoperationalcontrol") : undefined,
          monthsActive: gn("monthsactive") || 12,
          assetCategory,
          tier,
        };

        if (assetCategory === "REAL_ESTATE") {
          input.realEstate = {
            energyKWh: gn("energykwh"),
            gridEF: gn("gridef"),
            refrigerantKg: gn("refrigerantkg"),
            gwp: gn("gwp"),
            subMeterScope: g("submeterscope") || undefined,
            leasedAreaSqm: gn("leasedareasqm"),
            totalBuildingAreaSqm: gn("totalbuildingareasqm"),
            buildingType: g("buildingtype") || undefined,
            facilityPostcode: g("facilitypostcode"),
            annualLeaseCost: gn("annualleasecost"),
            currency: g("currency"),
            taxIncluded: g("taxincluded") ? gb("taxincluded") : undefined,
            spendYear: gn("spendyear"),
          };
        }

        if (assetCategory === "VEHICLES_EQUIPMENT") {
          input.vehiclesEquipment = {
            fuelVolume: gn("fuelvolume"),
            fuelType: g("fueltype"),
            kWh: gn("kwh"),
            annualOperatingHours: gn("annualoperatinghours"),
            powerSizeKW: gn("powersizekw"),
            equipmentCategory: g("equipmentcategory") || undefined,
            annualLeaseCost: gn("annualleasecost"),
            currency: g("currency"),
            taxIncluded: g("taxincluded") ? gb("taxincluded") : undefined,
            spendYear: gn("spendyear"),
            category: g("equipmentcategory") || undefined,
          };
        }

        const result = await calculateLeasedAsset(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_leased_assets").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: g("financialyear") || "FY2026",
          label: g("label") || `Import Lease Row ${i + 2}`,
          assetCategory: input.assetCategory,
          assetDirection: input.assetDirection,
          controlMethod: input.controlMethod,
          routingDestination: result.routingDestination,
          tier: input.tier,
          monthsActive: input.monthsActive,
          totalScope3CO2e: result.scope3CO2e,
          totalScope1_2CO2e: result.scope1_2CO2e,
          realEstateResult: result.realEstateResult || null,
          vehiclesEquipmentResult: result.vehiclesEquipmentResult || null,
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: g("useremail") || "",
          module: "leased-assets",
          recordId: "",
          newValue: { efMetadata: persistedEf, isDraft: false },
        }).catch(() => {});

        successCount++;
      } catch (rowErr) {
        errorCount++;
        errors.push(`Row ${i + 2}: ${String(rowErr)}`);
      }
    }

    return NextResponse.json({ success: true, imported: successCount, errors: errorCount, errorDetails: errors });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Import failed", error }, { status: 500 });
  }
}
