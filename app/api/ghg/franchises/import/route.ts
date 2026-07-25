import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateFranchise } from "@/lib/ghg/franchisesEngine";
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

        const input: any = {
          operator: g("operator") || "FRANCHISED",
          monthsActive: gn("monthsactive") || 12,
          tier: g("tier") || "TIER_2",
          energyKWh: gn("energykwh"),
          gridEF: gn("gridef"),
          gasKWh: gn("gaskwh"),
          gasEF: gn("gasef"),
          fleetFuelLitres: gn("fleetfuellitres"),
          fleetFuelEF: gn("fleetfuelef"),
          refrigerantKg: gn("refrigerantkg"),
          gwp: gn("gwp"),
          evidenceUrl: g("evidenceurl"),
          reportedScope3: gn("reportedscope3"),
          franchisePostcode: g("franchisepostcode"),
          floorAreaSqm: gn("floorareasqm"),
          deliveryVehicleCount: gn("deliveryvehiclecount"),
          franchiseType: g("franchisetype"),
          grossRevenue: gn("grossrevenue"),
          currency: g("currency"),
          spendYear: gn("spendyear"),
          sector: g("sector"),
        };

        const result = await calculateFranchise(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_franchises").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: g("financialyear") || "FY2026",
          label: g("label") || `Import Franchise Row ${i + 2}`,
          operator: input.operator,
          routingDestination: result.routingDestination,
          tier: input.tier,
          monthsActive: input.monthsActive,
          totalScope3CO2e: result.scope3CO2e,
          totalScope1_2CO2e: result.scope1_2CO2e,
          tier1Result: result.tier1Result || null,
          tier2Result: result.tier2Result || null,
          tier3Result: result.tier3Result || null,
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
          module: "franchises",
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
