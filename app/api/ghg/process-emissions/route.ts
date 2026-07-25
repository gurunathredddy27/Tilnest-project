import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateProcessEmissions } from "@/lib/ghg/process-emissions";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_process_emissions";
const MODULE = "process-emissions";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    const result = await calculateProcessEmissions(body);

    const company = body.company || "";

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            sector: body.sector,
            tier: body.tier,
            monthsActive: body.monthsActive || 12,
            routingDestination: result.routingDestination,
            totalScope1CO2e: result.scope1CO2e,
            hasAbatement: result.hasAbatement,
            abatementEfficiency: result.abatementEfficiency,
            highUncertainty: result.highUncertainty,
            tierBreakdown: result.tierBreakdown,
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
        sector: body.sector,
        tier: body.tier,
        monthsActive: body.monthsActive || 12,
        routingDestination: result.routingDestination,
        totalScope1CO2e: result.scope1CO2e,
        hasAbatement: result.hasAbatement,
        abatementEfficiency: result.abatementEfficiency,
        highUncertainty: result.highUncertainty,
        tierBreakdown: result.tierBreakdown,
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
      { success: false, message: "Failed to save process emissions entry" },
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
    const sector = searchParams.get("sector") || "";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (sector) query.sector = sector;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    let totalScope1CO2e = 0;

    records.forEach((r) => {
      totalScope1CO2e += r.totalScope1CO2e || 0;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope1CO2e,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch process emissions records" },
      { status: 500 },
    );
  }
}
