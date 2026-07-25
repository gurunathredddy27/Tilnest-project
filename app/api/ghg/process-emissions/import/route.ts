import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateProcessEmissions } from "@/lib/ghg/process-emissions";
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

        const sector = g("sector") || "CEMENT_PRODUCTION";
        const tier = g("tier") || "TIER_2";

        const input: any = {
          sector,
          tier,
          monthsActive: gn("monthsactive") || 12,
        };

        const gasType = g("gastype") || "CO2";
        const hasAbatement = gb("hasabatement");
        const abatementEfficiency = gn("abatementefficiency");

        if (tier === "TIER_1") {
          input.tier1 = { gasType, measuredMass: gn("measuredmass") || 0, massUnit: g("massunit") || "KG", gwpVersion: g("gwpversion") || "AR5" };
        } else if (tier === "TIER_2") {
          input.tier2 = { materialType: g("materialtype") || "", inputWeightKg: gn("inputweightkg") || 0, purityFraction: gn("purityfraction") || 1, fractionReacted: gn("fractionreacted") || 1, gasType, hasAbatement, abatementEfficiency };
        } else if (tier === "TIER_3") {
          input.tier3 = { productType: g("producttype") || "", outputWeightKg: gn("outputweightkg") || 0, gasType, hasAbatement, abatementEfficiency };
        } else if (tier === "TIER_4") {
          input.tier4 = { materialType: g("materialtype") || "", financialSpend: gn("financialspend") || 0, currency: g("currency") || "GBP", gasType, hasAbatement, abatementEfficiency };
        }

        const result = await calculateProcessEmissions(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_process_emissions").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: g("financialyear") || "FY2026",
          label: g("label") || `Import Process Row ${i + 2}`,
          sector: input.sector,
          tier: input.tier,
          monthsActive: input.monthsActive,
          totalScope1CO2e: result.scope1CO2e,
          hasAbatement: result.hasAbatement,
          abatementEfficiency: result.abatementEfficiency,
          highUncertainty: result.highUncertainty,
          tierBreakdown: result.tierBreakdown,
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
          module: "process-emissions",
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
