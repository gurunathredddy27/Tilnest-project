import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateTransportModule } from "@/lib/ghg/transportEngine";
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

        const moduleType = g("moduletype") || "FREIGHT";
        const tier = g("tier") || "TIER_1";
        const goodsDirection = g("goodsdirection") || "INBOUND";
        const whoPaid = g("whopaid") || "WE_PAID";

        const transportInput: any = {
          moduleType,
          goodsDirection,
          whoPaid,
          label: g("label") || `Import ${moduleType} Row ${i + 2}`,
          financialYear: g("financialyear") || "FY2026",
        };

        if (moduleType === "FREIGHT") {
          transportInput.freight = {
            tier,
            shipmentId: g("shipmentid"),
            totalWeightTonnes: gn("totalweighttonnes") || 0,
            coldChain: gb("coldchain"),
            fuelVolume: gn("fuelvolume"),
            fuelType: g("fueltype"),
            freightSpend: gn("freightspend"),
            currency: g("currency"),
            taxIncluded: gb("taxincluded"),
            spendYear: gn("spendyear"),
            legs: [],
          };
        }

        if (moduleType === "WAREHOUSING") {
          transportInput.warehousing = {
            tier,
            storageType: g("storagetype"),
            allocatedCO2e: gn("allocatedco2e"),
            areaRentedSqm: gn("arearentedsqm"),
            palletCount: gn("palletcount"),
            durationDays: gn("durationdays"),
            warehousingSpend: gn("warehousingspend"),
            currency: g("currency"),
            taxIncluded: gb("taxincluded"),
            spendYear: gn("spendyear"),
          };
        }

        const result = await calculateTransportModule(transportInput);

        const rawEf = extractEfMetadata(result, transportInput);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_transport").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: transportInput.financialYear,
          label: transportInput.label,
          moduleType,
          goodsDirection,
          whoPaid,
          routingCategory: result.routingCategory,
          tier: result.tier,
          totalScope3CO2e: result.scope3CO2e,
          freightInput: transportInput.freight || null,
          freightResult: result.freightResult || null,
          warehousingInput: transportInput.warehousing || null,
          warehousingResult: result.warehousingResult || null,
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
          module: "transport",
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
