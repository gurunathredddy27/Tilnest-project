import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateRefrigerant } from "@/lib/ghg/refrigerantEngine";
import { getEquipmentCategory } from "@/lib/ghg/refrigerantGwp";
import { normalizeEfMetadata, extractEfMetadata, logEfAuditEvent } from "@/lib/ghg/ef-audit";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();

    await client.connect();
    const db = client.db("tilnest");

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

    const rawEf = extractEfMetadata(result, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    const update: any = {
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
      isDraft: body.isDraft === true,
      updatedAt: new Date(),
    };

    await db.collection("ghg_refrigerants").updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    logEfAuditEvent({
      action: "record_updated",
      target: "emission_record",
      companyId: body.company || "",
      userId: body.userEmail || "",
      module: "refrigerants",
      recordId: id,
      newValue: { efMetadata: persistedEf },
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to update refrigerant entry", error },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const { id } = await params;

    await client.connect();
    const db = client.db("tilnest");

    const existing = await db.collection("ghg_refrigerants").findOne({ _id: new ObjectId(id) });

    await db.collection("ghg_refrigerants").deleteOne({
      _id: new ObjectId(id),
    });

    logEfAuditEvent({
      action: "record_deleted",
      target: "emission_record",
      companyId: existing?.company || "",
      userId: existing?.userEmail || "",
      module: "refrigerants",
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete refrigerant entry", error },
      { status: 500 }
    );
  }
}
