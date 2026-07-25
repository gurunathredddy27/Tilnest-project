import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { calculateWaste } from "@/lib/ghg/wasteEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_waste";
const MODULE = "waste";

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

    const result = await calculateWaste(body);

    const company = body.company || "";

    // Handle update (edit existing record by id)
    if (body.id) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      const updateFields: Record<string, any> = {
        label: body.label || "",
        module: body.module,
        tier: result.tier,
        monthsActive: body.monthsActive || 12,
        routingDestination: result.routingDestination,
        totalScope3CO2e: result.scope3CO2e || 0,
        totalBiogenicCO2: result.biogenicCO2 || 0,
        inputSnapshot: body,
        efMetadata: persistedEf,
        isDraft: body.isDraft === true,
        updatedAt: new Date(),
      };
      if (result.solidTier1Result) updateFields.solidTier1Result = result.solidTier1Result;
      if (result.solidTier2AResult) updateFields.solidTier2AResult = result.solidTier2AResult;
      if (result.solidTier2BResult) updateFields.solidTier2BResult = result.solidTier2BResult;
      if (result.solidTier3Result) updateFields.solidTier3Result = result.solidTier3Result;
      if (result.wastewaterTier1Result) updateFields.wastewaterTier1Result = result.wastewaterTier1Result;
      if (result.wastewaterTier2Result) updateFields.wastewaterTier2Result = result.wastewaterTier2Result;
      if (result.wastewaterTier3Result) updateFields.wastewaterTier3Result = result.wastewaterTier3Result;
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        { $set: updateFields }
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

    // Check draft→final update (via body.draftId)
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            label: body.label || "",
            module: body.module,
            tier: result.tier,
            monthsActive: body.monthsActive || 12,
            routingDestination: result.routingDestination,
            totalScope3CO2e: result.scope3CO2e || 0,
            totalBiogenicCO2: result.biogenicCO2 || 0,
            inputSnapshot: body,
            solidTier1Result: result.solidTier1Result || null,
            solidTier2AResult: result.solidTier2AResult || null,
            solidTier2BResult: result.solidTier2BResult || null,
            solidTier3Result: result.solidTier3Result || null,
            wastewaterTier1Result: result.wastewaterTier1Result || null,
            wastewaterTier2Result: result.wastewaterTier2Result || null,
            wastewaterTier3Result: result.wastewaterTier3Result || null,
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
        module: body.module,
        tier: result.tier,
        monthsActive: body.monthsActive || 12,
        routingDestination: result.routingDestination,
        totalScope3CO2e: result.scope3CO2e || 0,
        totalBiogenicCO2: result.biogenicCO2 || 0,
        solidTier1Result: result.solidTier1Result || null,
        solidTier2AResult: result.solidTier2AResult || null,
        solidTier2BResult: result.solidTier2BResult || null,
        solidTier3Result: result.solidTier3Result || null,
        wastewaterTier1Result: result.wastewaterTier1Result || null,
        wastewaterTier2Result: result.wastewaterTier2Result || null,
        wastewaterTier3Result: result.wastewaterTier3Result || null,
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
      { success: false, message: "Failed to save waste entry", error: String(error) },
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
    const module_ = searchParams.get("module") || "";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (module_) query.module = module_;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    let totalScope3CO2e = 0;
    let totalBiogenicCO2 = 0;
    let solidWasteCount = 0;
    let wastewaterCount = 0;

    records.forEach((r) => {
      totalScope3CO2e += r.totalScope3CO2e || 0;
      totalBiogenicCO2 += r.totalBiogenicCO2 || 0;
      if (r.module === "SOLID_WASTE") solidWasteCount++;
      else if (r.module === "WASTEWATER") wastewaterCount++;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope3CO2e,
        totalBiogenicCO2,
        solidWasteCount,
        wastewaterCount,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch waste records" },
      { status: 500 },
    );
  }
}
