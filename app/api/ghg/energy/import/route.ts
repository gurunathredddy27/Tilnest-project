import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { calculateEnergy } from "@/lib/ghg/energy/orchestrator";
import { SCOPE_MAP } from "@/lib/ghg/energy/constants";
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
      return NextResponse.json({ success: false, message: "CSV must have header + data rows" }, { status: 400 });
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    const client = await clientPromise;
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

        const energyType = g("energytype") || "PURCHASED_ELECTRICITY";
        const tier = g("tier") || "TIER_1";
        const financialYear = g("financialyear") || "FY2026";

        const result = await calculateEnergy({
          energyType: energyType as any,
          tier: tier as any,
          billingStartDate: g("billingstartdate"),
          billingEndDate: g("billingenddate"),
          financialYear,
          quantity: gn("quantity") || 0,
          unit: g("unit") || "kWh",
          supplierEmissionFactor: gn("supplieremissionfactor"),
          gridAverageFactor: gn("gridaveragefactor"),
          emissionFactor: gn("emissionfactor"),
          facilityPostcode: g("facilitypostcode"),
          buildingType: g("buildingtype") as any,
          floorArea: gn("floorarea"),
          gasFloorArea: gn("gasfloorarea"),
          financialSpend: gn("financialspend"),
          regionalAveragePricePerUnit: gn("regionalaveragepriceperunit"),
        });

        const rawEf = extractEfMetadata(result, {});
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        const energyRecord = {
          userEmail: g("useremail"),
          company,
          financialYear,
          energyType,
          tier,
          billingStartDate: g("billingstartdate"),
          billingEndDate: g("billingenddate"),
          unit: g("unit") || "kWh",
          facility: g("facility"),
          location: g("location"),
          buildingType: g("buildingtype"),
          facilityPostcode: g("facilitypostcode"),
          floorArea: gn("floorarea"),
          gasFloorArea: gn("gasfloorarea"),
          supplierEmissionFactor: gn("supplieremissionfactor"),
          gridAverageFactor: gn("gridaveragefactor"),
          emissionFactor: gn("emissionfactor"),
          scope: SCOPE_MAP[energyType] ?? 2,
          category: "energy",
          ...result,
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const insertResult = await db.collection("ghg_energy_entries").insertOne(energyRecord);

        await db.collection("ghg_scope3_cat3").insertOne({
          linkedEnergyId: insertResult.insertedId,
          userEmail: g("useremail"),
          company,
          financialYear,
          category: "fuel_energy_related_activities",
          scope3WTT: result.scope3WTT,
          scope3TnD: result.scope3TnD,
          totalScope3Emissions: result.totalScope3,
          energyType,
          tier,
          status: "AUTO_GENERATED",
          createdAt: new Date(),
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: g("useremail") || "",
          module: "energy",
          recordId: insertResult.insertedId.toHexString(),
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
