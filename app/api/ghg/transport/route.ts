import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateTransportModule } from "@/lib/ghg/transportEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent } from "@/lib/ghg/ef-audit";
import { extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_transport";
const MODULE = "transport";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    const result = await calculateTransportModule(body);

    if (result.blocked) {
      return NextResponse.json({
        success: false,
        blocked: true,
        message: result.blockMessage,
      }, { status: 422 });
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
            moduleType: body.moduleType,
            goodsDirection: body.goodsDirection,
            whoPaid: body.whoPaid,
            routingCategory: result.routingCategory,
            tier: result.tier,
            totalScope3CO2e: result.scope3CO2e,
            inputSnapshot: body,
            freightResult: result.freightResult || null,
            warehousingResult: result.warehousingResult || null,
            efMetadata: persistedEf,
            isDraft: false,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: "draft_to_final",
        target: "emission_record",
        companyId: body.company || "",
        userId: body.userEmail || "",
        module: MODULE,
        recordId: draftUpdate.id!.toHexString(),
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: draftUpdate.id!.toHexString(), calculation: result });
    }

    const company = body.company || "";
    const doc = buildRecord({
      db,
      collection: COLLECTION,
      body,
      engineResult: result,
      company,
      module: MODULE,
      extra: {
        moduleType: body.moduleType,
        goodsDirection: body.goodsDirection,
        whoPaid: body.whoPaid,
        routingCategory: result.routingCategory,
        tier: result.tier,
        totalScope3CO2e: result.scope3CO2e,
        freightResult: result.freightResult || null,
        warehousingResult: result.warehousingResult || null,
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
      { success: false, message: "Failed to save transport entry", error },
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
    const moduleType = searchParams.get("moduleType") || "";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (moduleType) query.moduleType = moduleType;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    let totalFreight = 0;
    let totalWarehousing = 0;
    let freightCount = 0;
    let warehousingCount = 0;

    records.forEach((r) => {
      if (r.moduleType === "FREIGHT") {
        totalFreight += r.totalScope3CO2e || 0;
        freightCount++;
      } else if (r.moduleType === "WAREHOUSING") {
        totalWarehousing += r.totalScope3CO2e || 0;
        warehousingCount++;
      }
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope3CO2e: totalFreight + totalWarehousing,
        totalFreight,
        totalWarehousing,
        freightCount,
        warehousingCount,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch transport records", error },
      { status: 500 }
    );
  }
}
