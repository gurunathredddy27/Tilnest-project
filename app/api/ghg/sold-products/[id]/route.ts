import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateSoldProduct } from "@/lib/ghg/soldProductsEngine";
import { normalizeEfMetadata, extractEfMetadata, logEfAuditEvent } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_sold_products";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();

    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateSoldProduct({
      classification: body.classification,
      cat10: body.cat10,
      cat11: body.cat11,
      cat12: body.cat12,
      efOverrides: body.efOverrides,
    });

    const rawEf = extractEfMetadata(result, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    const update: any = {
      classification: body.classification,
      productName: body.productName || "",
      productId: body.productId || "",
      financialYear: body.financialYear || "FY2026",
      cat10Enabled: result.cat10Enabled,
      cat10Input: body.cat10 || null,
      cat10Result: result.cat10 || null,
      cat11Enabled: result.cat11Enabled,
      cat11Pathway: result.cat11Pathway || null,
      cat11Input: body.cat11 || null,
      cat11Result: result.cat11 || null,
      cat12Enabled: result.cat12Enabled,
      cat12Input: body.cat12 || null,
      cat12Result: result.cat12 || null,
      totalScope3CO2e: result.totalScope3CO2e,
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
      module: "sold-products",
      recordId: id,
      newValue: { efMetadata: persistedEf },
    }).catch(() => {});

    return NextResponse.json({ success: true, calculation: result });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to update sold product entry" },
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
      module: "sold-products",
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete sold product entry" },
      { status: 500 }
    );
  }
}
