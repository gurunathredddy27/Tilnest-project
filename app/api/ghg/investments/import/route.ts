import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateInvestment } from "@/lib/ghg/investments/investmentsEngine";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const defaultCompany = (formData.get("company") as string) || "";
    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ success: false, message: "CSV must have header row + data rows" }, { status: 400 });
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

        const rawCompany = g("company") || g("companyid") || defaultCompany;
        const input: any = {
          company: rawCompany,
          companyId: rawCompany,
          userEmail: g("useremail") || "",
          financialYear: g("financialyear") || "FY2026",
          investeeName: g("investeename"),
          valuationDate: g("valuationdate"),
          investeeSectorCode: g("investeesectorcode"),
          assetClass: g("assetclass"),
          controllingInterest: gb("controllinginterest"),
          isLeadArranger: gb("isleadarranger"),
          hasAvoidedEmissions: gb("hasavoidedemissions"),
          avoidedEmissionsCO2e: gn("avoidedemissions"),
          insuranceType: g("insurancetype") || undefined,
          isCashEquivalent: gb("iscashequivalent"),
          isShortPosition: gb("isshortposition"),
          isDerivative: gb("isderivative"),
          outstandingAmount: gn("outstandingamount") || 0,
          evic: gn("evic"),
          totalEquityDebt: gn("totalequitydebt"),
          propertyValue: gn("propertyvalue"),
          vehicleValueAtOrigination: gn("vehiclevalue"),
          uopEquityDebt: gn("uopequitydebt"),
          collateralEmissions: gn("collateralemissions"),
          poolAttributionFactor: gn("poolattributionfactor"),
          trancheAttributionFactor: gn("trancheattributionfactor"),
          investmentAmountInTranche: gn("trancheinvestment"),
          trancheSize: gn("tranchesize"),
          exposure: gn("exposure"),
          pppAdjustedGDP: gn("pppgdp"),
          baseYearOfGDP: gn("baseyearofgdp"),
          investeeScope1: gn("investeescope1") || 0,
          investeeScope2: gn("investeescope2") || 0,
          investeeScope3: gn("investeescope3") || 0,
          buildingEmissions: gn("buildingemissions"),
          vehicleEmissions: gn("vehicleemissions"),
          projectEmissions: gn("projectemissions"),
          sovereignProductionEmissions: gn("sovereignproductionemissions"),
          sovereignConsumptionEmissions: gn("sovereignconsumptionemissions"),
          facilitatedAmount: gn("facilitatedamount"),
          companyValueForFacilitated: gn("companyvaluefacilitated"),
          annualEmissions: gn("annualemissions"),
          premium: gn("premium"),
          customerRevenue: gn("customerrevenue"),
          companyEmissions: gn("companyemissions"),
          totalProjectCost: gn("totalprojectcost"),
          specificPremium: gn("specificpremium"),
          totalVehicleOwnershipCost: gn("totalvehicleownershipcost"),
          cededPremium: gn("cededpremium"),
          grossPremium: gn("grosspremium"),
          cedentIAE: gn("cedentiae"),
          averageSectorRevenue: gn("avgsectorrevenue"),
          averageSectorEF: gn("avgsectoref"),
          dqSource: g("dqsource") || undefined,
        };

        const result = calculateInvestment(input);

        const rawEf = extractEfMetadata(result, input);
        const persistedEf = normalizeEfMetadata(rawEf);

        const insertResult = await db.collection("ghg_investments").insertOne({
          ...input,
          assetValidation: result.assetValidation,
          financedEmissions: result.financedEmissions,
          facilitatedEmissions: result.facilitatedEmissions,
          insuranceEmissions: result.insuranceEmissions,
          totalScope3CO2e: result.totalScope3CO2e,
          scope1_2: result.scope1_2,
          scope3: result.scope3,
          dqScores: result.dqScores,
          attributionFactor: result.attributionFactor,
          avoidedEmissions: result.avoidedEmissions,
          dualDataset: result.dualDataset || null,
          metadata: result.metadata,
          inputSnapshot: input,
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: rawCompany,
          userId: g("useremail") || "",
          module: "investments",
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
