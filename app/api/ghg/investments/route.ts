import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { calculateInvestment } from "@/lib/ghg/investments/investmentsEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_investments";
const MODULE = "investments";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    // Handle update by id (edit existing record — draft or final)
    if (body.id && body._action !== "delete") {
      const result = calculateInvestment(body);
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
            company: body.company || "",
            userEmail: body.userEmail || "",
            financialYear: body.financialYear || "FY2026",
            label: body.label || "",
            investeeName: body.investeeName || "",
            valuationDate: body.valuationDate || new Date().toISOString().slice(0, 10),
            investeeSectorCode: body.investeeSectorCode || "",
            assetClass: body.assetClass,
            controllingInterest: body.controllingInterest || false,
            isLeadArranger: body.isLeadArranger || false,
            insuranceType: body.insuranceType || null,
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
            efMetadata: persistedEf,
            efOverrides: body.efOverrides || null,
            isDraft: body.isDraft === true,
            inputSnapshot: body,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: "record_updated",
        target: "emission_record",
        companyId: body.company || "",
        userId: body.userEmail || "",
        module: MODULE,
        recordId: body.id,
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: body.id, calculation: result });
    }

    const result = calculateInvestment(body);

    const company = body.company || body.companyId || "";

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            company: body.company || "",
            userEmail: body.userEmail || "",
            financialYear: body.financialYear || "FY2026",
            label: body.label || "",
            investeeName: body.investeeName || "",
            valuationDate: body.valuationDate || new Date().toISOString().slice(0, 10),
            investeeSectorCode: body.investeeSectorCode || "",
            assetClass: body.assetClass,
            controllingInterest: body.controllingInterest || false,
            isLeadArranger: body.isLeadArranger || false,
            insuranceType: body.insuranceType || null,
            inputSnapshot: body,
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
            efMetadata: persistedEf,
            efOverrides: body.efOverrides || null,
            isDraft: false,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: "draft_to_final",
        target: "emission_record",
        companyId: company,
        userId: body.userEmail || "",
        module: MODULE,
        recordId: draftUpdate.id!.toHexString(),
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: draftUpdate.id!.toHexString(), calculation: result });
    }

    const doc = buildRecord({
      db,
      collection: COLLECTION,
      body,
      engineResult: result,
      company,
      module: MODULE,
      extra: {
        companyId: company,
        investeeName: body.investeeName || "",
        valuationDate: body.valuationDate || new Date().toISOString().slice(0, 10),
        investeeSectorCode: body.investeeSectorCode || "",
        assetClass: body.assetClass,
        controllingInterest: body.controllingInterest || false,
        isLeadArranger: body.isLeadArranger || false,
        insuranceType: body.insuranceType || null,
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
      },
    });

    const insertResult = await db.collection(COLLECTION).insertOne(doc);

    logEfAuditEvent({
      action: "record_created",
      target: "emission_record",
      companyId: company,
      userId: body.userEmail || "",
      module: MODULE,
      recordId: insertResult.insertedId.toHexString(),
      newValue: { efMetadata: doc.efMetadata, isDraft: doc.isDraft },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      insertedId: insertResult.insertedId,
      calculation: result,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save investment entry", error },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || searchParams.get("companyId") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    query.isDraft = isDraftParam !== null ? isDraftParam === "true" : false;

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    const totalFinanced = records.reduce((s, r) => s + (r.financedEmissions || 0), 0);
    const totalFacilitated = records.reduce((s, r) => s + (r.facilitatedEmissions || 0), 0);
    const totalInsurance = records.reduce((s, r) => s + (r.insuranceEmissions || 0), 0);
    const totalScope3 = records.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);

    const assetClassCounts: Record<string, number> = {};
    records.forEach((r) => {
      const ac = r.assetClass || "unknown";
      assetClassCounts[ac] = (assetClassCounts[ac] || 0) + 1;
    });

    const dqEntries = records
      .filter((r) => r.dqScores?.scope1_2 > 0)
      .map((r) => r.dqScores.scope1_2);
    const avgDQScope1_2 =
      dqEntries.length > 0 ? dqEntries.reduce((s, v) => s + v, 0) / dqEntries.length : 0;

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalFinanced,
        totalFacilitated,
        totalInsurance,
        totalScope3,
        recordCount: records.length,
        assetClassCounts,
        avgDQScope1_2: Math.round(avgDQScope1_2 * 10) / 10,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch investments", error },
      { status: 500 }
    );
  }
}
