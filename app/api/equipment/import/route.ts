import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { calculateMobileCombustion } from "@/lib/ghg/mobileCombustionEngine";
import { saveMobileCombustionResults } from "@/lib/ghg/mobileCombustion";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "equipment";
const MODULE = "equipment";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const company = (formData.get("company") as string) || "";
    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text
      .split(/[\r\n]+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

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
        const g = (col: string) => {
          const idx = headers.indexOf(col);
          return idx >= 0 ? vals[idx] || "" : "";
        };
        const gn = (col: string) => {
          const v = g(col);
          return v ? parseFloat(v) : undefined;
        };

        const datatier = g("datatier") || "Tier 1";
        let activityType: "fuel" | "hours" | "distance" | "spend" = "fuel";
        let hours = 0;
        let fuelVolume = 0;
        let spend = 0;

        if (datatier === "Tier 1") {
          activityType = "fuel";
          fuelVolume = gn("fuelvolume") || 0;
        } else if (datatier === "Tier 2") {
          activityType = "hours";
          hours = gn("operatinghours") || 0;
        } else {
          activityType = "spend";
          spend = gn("fuelspend") || 0;
        }

        const body: any = {
          assetId: g("assetid"),
          name: g("name"),
          equipmentClass: g("equipmentclass"),
          manufacturer: g("manufacturer"),
          model: g("model"),
          engineKW: gn("enginekw") || 0,
          fuelType: g("fueltype") || "Diesel",
          status: g("status") || "Active",
          activityDate: g("activitydate"),
          dataTier: datatier,
          fuelVolume,
          fuelUnit: g("fuelunit") || "litre",
          operatingHours: hours,
          loadFactor: gn("loadfactor") || 1,
          fuelSpend: spend,
          currency: g("currency") || "USD",
          biogenicBlendPercentage: gn("biogenicblendpercentage") || 0,
          userEmail: g("useremail"),
        };

        const emissions = await calculateMobileCombustion({
          fuelType: body.fuelType,
          engineKW: body.engineKW,
          activityType,
          hours,
          fuelVolume,
          fuelUnit: body.fuelUnit as any,
          spend,
          loadFactor: body.loadFactor,
          biogenicBlendPercentage: body.biogenicBlendPercentage,
          vehicleClass: body.equipmentClass,
        });

        const rawEf = extractEfMetadata(emissions, body);
        const persistedEf = normalizeEfMetadata(rawEf);

        const doc = {
          ...body,
          company,
          ...emissions,
          efMetadata: persistedEf,
          isDraft: body.isDraft === true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const insResult = await db.collection(COLLECTION).insertOne(doc);

        await saveMobileCombustionResults({
          scope3_3: emissions.scope3_3,
          memoCO2: emissions.memoCO2,
          assetId: String(insResult.insertedId),
          fuelType: body.fuelType || "Diesel",
          activityDate: body.activityDate,
          company,
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: body.userEmail || "",
          module: MODULE,
          recordId: insResult.insertedId.toHexString(),
          newValue: { efMetadata: persistedEf, isDraft: false },
        }).catch(() => {});

        successCount++;
      } catch (rowErr) {
        errorCount++;
        errors.push(`Row ${i + 2}: ${String(rowErr)}`);
      }
    }

    return NextResponse.json({
      success: true,
      imported: successCount,
      errors: errorCount,
      errorDetails: errors,
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Import failed", error }, { status: 500 });
  }
}
