import { NextRequest, NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateRefrigerant } from "@/lib/ghg/refrigerantEngine";
import { getGwpFactor, getEquipmentCategory } from "@/lib/ghg/refrigerantGwp";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_refrigerants";
const MODULE = "refrigerants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    const calcInput = {
      path: body.path,
      refrigerantType: body.refrigerantType,
      unit: body.unit || "kg",
      amountAdded: body.amountAdded,
      equipmentTotalCapacity: body.equipmentTotalCapacity,
      amountRecovered: body.amountRecovered,
      equipmentCategory: body.equipmentCategory,
      monthsActive: body.monthsActive ?? 12,
      efOverrides: body.efOverrides,
      efMetadata: body.efMetadata,
    };

    const result = await calculateRefrigerant(calcInput);

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: 400 }
      );
    }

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
            path: body.path,
            activityDate: body.activityDate ? new Date(body.activityDate) : null,
            facilityLocationId: body.facilityLocationId || "",
            equipmentId: body.equipmentId || "",
            refrigerantType: body.refrigerantType,
            unit: body.unit || "kg",
            baseUnitNormalizedAmount: result.baseUnitNormalizedAmount,
            amountAdded: body.amountAdded || 0,
            equipmentTotalCapacity: body.equipmentTotalCapacity || 0,
            amountRecovered: body.amountRecovered || 0,
            equipmentCategory: body.equipmentCategory || "",
            monthsActive: body.monthsActive ?? 12,
            gwpFactor: result.gwpFactor,
            defaultAnnualLeakRate: body.equipmentCategory
              ? getEquipmentCategory(body.equipmentCategory)?.defaultLeakRate ?? null
              : null,
            leakedAmount: result.leakedAmount,
            scope1CO2e: result.scope1CO2e,
            highUncertainty: result.highUncertainty,
            evidenceUrl: body.evidenceUrl || "",
            notes: body.notes || "",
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
        companyId: company,
        path: body.path,
        activityDate: body.activityDate ? new Date(body.activityDate) : null,
        facilityLocationId: body.facilityLocationId || "",
        equipmentId: body.equipmentId || "",
        refrigerantType: body.refrigerantType,
        unit: body.unit || "kg",
        baseUnitNormalizedAmount: result.baseUnitNormalizedAmount,
        amountAdded: body.amountAdded || 0,
        equipmentTotalCapacity: body.equipmentTotalCapacity || 0,
        amountRecovered: body.amountRecovered || 0,
        equipmentCategory: body.equipmentCategory || "",
        monthsActive: body.monthsActive ?? 12,
        gwpFactor: result.gwpFactor,
        defaultAnnualLeakRate: body.equipmentCategory
          ? getEquipmentCategory(body.equipmentCategory)?.defaultLeakRate ?? null
          : null,
        leakedAmount: result.leakedAmount,
        scope1CO2e: result.scope1CO2e,
        highUncertainty: result.highUncertainty,
        evidenceUrl: body.evidenceUrl || "",
        notes: body.notes || "",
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
      calculation: {
        leakedAmount: result.leakedAmount,
        gwpFactor: result.gwpFactor,
        scope1CO2e: result.scope1CO2e,
        highUncertainty: result.highUncertainty,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save refrigerant entry", error },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const company = req.nextUrl.searchParams.get("company");
    const isDraftParam = req.nextUrl.searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    const total = records.reduce((sum, r) => sum + (r.scope1CO2e || 0), 0);
    const pathCounts: Record<string, number> = { A: 0, B: 0, C: 0 };
    records.forEach((r: any) => {
      const key = r.path as string;
      if (pathCounts[key] !== undefined) pathCounts[key]++;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        total,
        recordCount: records.length,
        pathCounts,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch refrigerant entries", error },
      { status: 500 }
    );
  }
}
