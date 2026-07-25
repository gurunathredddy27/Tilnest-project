import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateCommuting } from "@/lib/ghg/employee-commuting";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_employee_commuting";
const MODULE = "employee-commuting";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body._action === "delete") {
      await client.connect();
      const db = client.db("tilnest");
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateCommuting(body);

    const company = body.company || "";

    // Handle update (edit existing record by id)
    if (body.id) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
            label: body.label || "",
            tier: body.tier,
            monthsActive: body.monthsActive || 12,
            routingDestination: result.routingDestination,
            totalScope3CO2e: result.scope3CO2e || 0,
            totalCommuteEmissions: result.totalCommuteEmissions || 0,
            totalWFHEmissions: result.totalWFHEmissions || 0,
            totalCompanyHeadcount: result.totalCompanyHeadcount || 0,
            isFullyRemote: result.isFullyRemote || false,
            inputSnapshot: body,
            employeeResults: result.employeeResults || null,
            region: result.region || null,
            modalSplit: result.modalSplit || null,
            regionalAvgDistanceKm: result.regionalAvgDistanceKm || null,
            nationalAverageEF: result.nationalAverageEF || null,
            highUncertainty: result.highUncertainty || false,
            responseRate: result.responseRate || 0,
            responseRateLow: result.responseRateLow || false,
            extrapolationFactor: result.extrapolationFactor || 1,
            efMetadata: persistedEf,
            isDraft: body.isDraft === true,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: "record_updated",
        target: "emission_record",
        companyId: company,
        userId: body.userEmail || "",
        module: MODULE,
        recordId: body.id,
        newValue: { efMetadata: persistedEf, isDraft: body.isDraft === true },
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: body.id, calculation: result });
    }

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            label: body.label || "",
            tier: body.tier,
            monthsActive: body.monthsActive || 12,
            routingDestination: result.routingDestination,
            totalScope3CO2e: result.scope3CO2e || 0,
            totalCommuteEmissions: result.totalCommuteEmissions || 0,
            totalWFHEmissions: result.totalWFHEmissions || 0,
            totalCompanyHeadcount: result.totalCompanyHeadcount || 0,
            isFullyRemote: result.isFullyRemote || false,
            inputSnapshot: body,
            employeeResults: result.employeeResults || null,
            region: result.region || null,
            modalSplit: result.modalSplit || null,
            regionalAvgDistanceKm: result.regionalAvgDistanceKm || null,
            nationalAverageEF: result.nationalAverageEF || null,
            highUncertainty: result.highUncertainty || false,
            responseRate: result.responseRate || 0,
            responseRateLow: result.responseRateLow || false,
            extrapolationFactor: result.extrapolationFactor || 1,
            efMetadata: persistedEf,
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
        inputSnapshot: body,
        tier: body.tier,
        monthsActive: body.monthsActive || 12,
        routingDestination: result.routingDestination,
        totalScope3CO2e: result.scope3CO2e,
        totalCommuteEmissions: result.totalCommuteEmissions,
        totalWFHEmissions: result.totalWFHEmissions,
        totalCompanyHeadcount: result.totalCompanyHeadcount,
        isFullyRemote: result.isFullyRemote,
        employeeResults: result.employeeResults || null,
        region: result.region || null,
        modalSplit: result.modalSplit || null,
        regionalAvgDistanceKm: result.regionalAvgDistanceKm || null,
        nationalAverageEF: result.nationalAverageEF || null,
        highUncertainty: result.highUncertainty || false,
        responseRate: result.responseRate || 0,
        responseRateLow: result.responseRateLow || false,
        extrapolationFactor: result.extrapolationFactor || 1,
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
      { success: false, message: "Failed to save employee commuting entry" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    let totalScope3CO2e = 0;
    let totalCommuteEmissions = 0;
    let totalWFHEmissions = 0;
    let totalHeadcount = 0;

    records.forEach((r) => {
      totalScope3CO2e += r.totalScope3CO2e || 0;
      totalCommuteEmissions += r.totalCommuteEmissions || 0;
      totalWFHEmissions += r.totalWFHEmissions || 0;
      totalHeadcount += r.totalCompanyHeadcount || 0;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope3CO2e,
        totalCommuteEmissions,
        totalWFHEmissions,
        totalHeadcount,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch employee commuting records" },
      { status: 500 },
    );
  }
}
