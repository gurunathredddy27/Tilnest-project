import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateWaste } from "@/lib/ghg/wasteEngine";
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

        const moduleType = g("module") || "SOLID_WASTE";
        const tier = g("tier") || "TIER_2A";

        const input: any = {
          module: moduleType,
          tier,
          monthsActive: gn("monthsactive") || 12,
        };

        if (moduleType === "SOLID_WASTE") {
          if (tier === "TIER_1") {
            input.tier1 = { collectionPeriod: g("collectionperiod") || "FY2026", providerName: g("providername") || "", providerReportedCO2e: gn("providerreportedco2e") || 0, providerReportedBiogenicCO2: gn("providerreportedbiogenicco2") || 0, methodologyUrl: g("methodologyurl") || "" };
          } else if (tier === "TIER_2A") {
            input.tier2a = { wasteCategory: g("wastecategory") || "GENERAL_WASTE", weightKg: gn("weightkg") || 0, treatmentMethod: g("treatmentmethod") || "LANDFILL", transportDistanceKm: gn("transportdistancekm") || 0, transportMode: g("transportmode") || "ROAD" };
          } else if (tier === "TIER_2B") {
            input.tier2b = { wasteCategory: g("wastecategory") || "GENERAL_WASTE", binVolumeLiters: gn("binvolumeliters") || 0, numberOfBins: gn("numberofbins") || 0, collectionFrequencyPerYear: gn("collectionfrequencyperyear") || 0, averagePercentFull: gn("averagepercentfull") || 100, treatmentMethod: g("treatmentmethod") || "LANDFILL", transportDistanceKm: gn("transportdistancekm") || 0, transportMode: g("transportmode") || "ROAD" };
          } else if (tier === "TIER_3") {
            input.tier3 = { spendAmount: gn("spendamount") || 0, currency: g("currency") || "GBP", collectionPeriod: g("collectionperiod") || "FY2026" };
          }
        } else if (moduleType === "WASTEWATER") {
          if (tier === "TIER_1") {
            input.tier1 = { collectionPeriod: g("collectionperiod") || "FY2026", providerName: g("providername") || "", providerReportedCO2e: gn("providerreportedco2e") || 0, evidenceUrl: g("evidenceurl") || "" };
          } else if (tier === "TIER_2") {
            input.tier2 = { volumeKL: gn("volumekl") || 0, treatmentType: g("treatmenttype") || "MUNICIPAL", effluentType: g("effluenttype") || "STANDARD_SEWAGE", codMgPerLiter: gn("codmgperliter") !== undefined ? gn("codmgperliter") : undefined };
          } else if (tier === "TIER_3") {
            input.tier3 = { spendAmount: gn("spendamount") || 0, currency: g("currency") || "GBP", collectionPeriod: g("collectionperiod") || "FY2026" };
          }
        }

        const result = await calculateWaste(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_waste").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: g("financialyear") || "FY2026",
          label: g("label") || `Import ${input.module} Row ${i + 2}`,
          module: input.module,
          tier: input.tier,
          monthsActive: input.monthsActive,
          totalScope3CO2e: result.scope3CO2e,
          totalBiogenicCO2: result.biogenicCO2,
          solidTier1Result: result.solidTier1Result || null,
          solidTier2AResult: result.solidTier2AResult || null,
          solidTier2BResult: result.solidTier2BResult || null,
          solidTier3Result: result.solidTier3Result || null,
          wastewaterTier1Result: result.wastewaterTier1Result || null,
          wastewaterTier2Result: result.wastewaterTier2Result || null,
          wastewaterTier3Result: result.wastewaterTier3Result || null,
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
          module: "waste",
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
