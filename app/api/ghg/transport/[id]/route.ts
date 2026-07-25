import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateTransportModule } from "@/lib/ghg/transportEngine";
import { normalizeEfMetadata, extractEfMetadata, logEfAuditEvent } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_transport";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();

    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateTransportModule(body);

    const rawEf = extractEfMetadata(result, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    const update: any = {
      moduleType: body.moduleType,
      goodsDirection: body.goodsDirection,
      whoPaid: body.whoPaid,
      label: body.label || "",
      financialYear: body.financialYear || "FY2026",
      routingCategory: result.routingCategory,
      tier: result.tier,
      totalScope3CO2e: result.scope3CO2e,
      freightResult: result.freightResult || null,
      warehousingResult: result.warehousingResult || null,
      efMetadata: persistedEf,
      efOverrides: body.efOverrides || null,
      isDraft: body.isDraft === true,
      inputSnapshot: body,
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
      module: "transport",
      recordId: id,
      newValue: { efMetadata: persistedEf },
    }).catch(() => {});

    return NextResponse.json({ success: true, calculation: result });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to update transport entry" },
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
      module: "transport",
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete transport entry" },
      { status: 500 }
    );
  }
}
