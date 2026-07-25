import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { logEfAuditEvent } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_investments";

type Params = {
  params: Promise<{ id: string }>;
};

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
      module: "investments",
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete investment entry" },
      { status: 500 }
    );
  }
}
