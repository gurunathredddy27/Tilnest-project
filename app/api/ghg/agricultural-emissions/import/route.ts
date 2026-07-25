import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateAgriculturalEmissions } from "@/lib/ghg/agricultural-emissions";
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

        const tier = g("tier") || "TIER_2_LIVESTOCK";

        const input: any = {
          label: g("label") || `Import Agriculture Row ${i + 2}`,
          financialYear: g("financialyear") || "FY2026",
          tier,
          monthsActive: gn("monthsactive") || 12,
        };

        if (tier === "TIER_1") {
          input.tier1 = { activityDate: g("activitydate") || "", measuredCO2e: gn("measuredco2e") || 0, evidenceUrl: g("evidenceurl") || "" };
        } else if (tier === "TIER_2_LIVESTOCK") {
          input.tier2Livestock = { animalType: g("animaltype") || "DAIRY_CATTLE", headCount: gn("headcount") || 0, climateRegion: g("climateregion") || "TEMPERATE", manureSystem: g("manuresystem") || "PASTURE" };
        } else if (tier === "TIER_2_CROP") {
          input.tier2Crop = { amendmentType: g("amendmenttype") || "SYNTHETIC_NITROGEN", appliedMassKg: gn("appliedmasskg") || 0, nitrogenFraction: gn("nitrogenfraction") };
        } else if (tier === "TIER_3") {
          input.tier3 = { landUseType: g("landusetype") || "CROPLAND", hectares: gn("hectares") || 0, climateRegion: g("climateregion") || "TEMPERATE" };
        } else if (tier === "TIER_4") {
          input.tier4 = { spendAmount: gn("spendamount") || 0, currency: g("currency") || "GBP", category: g("category") || "LIVESTOCK", animalType: g("animaltype") || undefined, amendmentType: g("amendmenttype") || undefined, climateRegion: g("climateregion") || undefined, manureSystem: g("manuresystem") || undefined };
        }

        const result = await calculateAgriculturalEmissions(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_agricultural_emissions").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: input.financialYear,
          label: input.label,
          tier: input.tier,
          monthsActive: input.monthsActive,
          totalScope1CO2e: result.scope1CO2e,
          highUncertainty: result.highUncertainty,
          tierBreakdown: result.tierBreakdown,
          inputSnapshot: input,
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
          module: "agricultural-emissions",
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
