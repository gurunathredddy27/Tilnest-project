import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { calculateBusinessTravel } from "@/lib/ghg/businessTravelEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_business_travel";
const MODULE = "business-travel";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    // Handle update (edit existing record by id)
    if (body.id && body._action !== "delete") {
      const result = await calculateBusinessTravel(body);
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
            label: body.label,
            bucket: body.bucket,
            tier: result.tier,
            totalScope3CO2e: result.totalScope3CO2e,
            airTravelResult: result.airTravelResult || null,
            roadRailResult: result.roadRailResult || null,
            accommodationResult: result.accommodationResult || null,
            eventSpaceResult: result.eventSpaceResult || null,
            efMetadata: persistedEf,
            inputSnapshot: body,
            isDraft: body.isDraft === true,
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
        newValue: { efMetadata: persistedEf, isDraft: body.isDraft === true },
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: body.id, calculation: result });
    }

    const result = await calculateBusinessTravel(body);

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
            bucket: body.bucket,
            tier: result.tier,
            totalScope3CO2e: result.totalScope3CO2e,
            airTravelResult: result.airTravelResult || null,
            roadRailResult: result.roadRailResult || null,
            accommodationResult: result.accommodationResult || null,
            eventSpaceResult: result.eventSpaceResult || null,
            efMetadata: persistedEf,
            inputSnapshot: body,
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
        bucket: body.bucket,
        tier: result.tier,
        totalScope3CO2e: result.totalScope3CO2e,
        airTravelResult: result.airTravelResult || null,
        roadRailResult: result.roadRailResult || null,
        accommodationResult: result.accommodationResult || null,
        eventSpaceResult: result.eventSpaceResult || null,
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
      { success: false, message: "Failed to save business travel entry", error },
      { status: 500 }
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

    const bucketCounts: Record<string, number> = {};
    let totalEmissions = 0;
    records.forEach((r) => {
      const b = r.bucket || "unknown";
      bucketCounts[b] = (bucketCounts[b] || 0) + 1;
      totalEmissions += r.totalScope3CO2e || 0;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope3CO2e: totalEmissions,
        recordCount: records.length,
        bucketCounts,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch business travel records", error },
      { status: 500 }
    );
  }
}
