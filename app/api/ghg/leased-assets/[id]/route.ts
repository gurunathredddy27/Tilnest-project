import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateLeasedAsset } from "@/lib/ghg/leasedAssetsEngine";
import { normalizeEfMetadata, extractEfMetadata, logEfAuditEvent } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_leased_assets";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();

    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateLeasedAsset(body);

    const rawEf = extractEfMetadata(result, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    const update: any = {
      controlMethod: body.controlMethod,
      assetDirection: body.assetDirection,
      leaseType: body.leaseType || null,
      hasOperationalControl: body.hasOperationalControl ?? null,
      assetCategory: body.assetCategory,
      tier: result.tier,
      monthsActive: body.monthsActive || 12,
      label: body.label || "",
      financialYear: body.financialYear || "FY2026",
      routingDestination: result.routingDestination,
      totalScope3CO2e: result.scope3CO2e,
      totalScope1_2CO2e: result.scope1_2CO2e,
      efMetadata: persistedEf,
      efOverrides: body.efOverrides || null,
      isDraft: body.isDraft === true,
      inputSnapshot: body,
      realEstateResult: result.realEstateResult || null,
      vehiclesEquipmentResult: result.vehiclesEquipmentResult || null,
      updatedAt: new Date(),
    };

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    logEfAuditEvent({
      action: "record_updated",
      target: "emission_record",
      companyId: body.company || "",
      userId: body.userEmail || "",
      module: "leased-assets",
      recordId: id,
      newValue: { efMetadata: persistedEf },
    }).catch(() => {});

    return NextResponse.json({ success: true, calculation: result });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to update leased asset entry" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    await client.connect();
    const db = client.db("tilnest");

    const existing = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });

    await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });

    logEfAuditEvent({
      action: "record_deleted",
      target: "emission_record",
      companyId: existing?.company || "",
      userId: existing?.userEmail || "",
      module: "leased-assets",
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete leased asset entry" },
      { status: 500 }
    );
  }
}
