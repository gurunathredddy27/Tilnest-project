import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { calculateMobileCombustion } from "@/lib/ghg/mobileCombustionEngine";
import { saveMobileCombustionResults } from "@/lib/ghg/mobileCombustion";
import { ObjectId } from "mongodb";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "equipment";
const MODULE = "equipment";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");

    const client = await clientPromise;
    const db = client.db("tilnest");

    const query: any = { _id: new ObjectId(id) };
    if (company) query.company = company;

    const equipment = await db.collection(COLLECTION).findOne(query);

    if (!equipment) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
    }

    return NextResponse.json(equipment);
  } catch {
    return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
  }
}

export async function PUT(req: Request, { params }: Params) {
  try {
    const body = await req.json();
    const { id } = await params;

    const client = await clientPromise;
    await client.connect();
    const db = client.db("tilnest");

    const emissions = await calculateMobileCombustion({
      fuelType: body.fuelType,
      activityType: body.activityType,
      fuelVolume: body.fuelVolume,
      fuelUnit: body.fuelUnit,
      hours: body.hours,
      engineKW: body.engineKW,
      loadFactor: body.loadFactor,
      spend: body.spend,
      biogenicBlendPercentage: body.biogenicBlendPercentage,
      efOverrides: body.efOverrides,
    });

    const rawEf = extractEfMetadata(emissions, body);
    const persistedEf = normalizeEfMetadata(rawEf);

    const query: any = { _id: new ObjectId(id) };
    if (body.company) query.company = body.company;

    const result = await db.collection(COLLECTION).updateOne(
      query,
      {
        $set: {
          ...body,
          company: body.company || "",
          ...emissions,
          efMetadata: persistedEf,
          isDraft: body.isDraft === true,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
    }

    await saveMobileCombustionResults({
      scope3_3: emissions.scope3_3,
      memoCO2: emissions.memoCO2,
      assetId: id,
      fuelType: body.fuelType || "Diesel",
      activityDate: body.activityDate,
      company: body.company || "",
      userEmail: body.userEmail,
      financialYear: body.financialYear,
    });

    logEfAuditEvent({
      action: "record_updated",
      target: "emission_record",
      companyId: body.company || "",
      userId: body.userEmail || "",
      module: MODULE,
      recordId: id,
      newValue: { efMetadata: persistedEf },
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");

    const client = await clientPromise;
    await client.connect();
    const db = client.db("tilnest");

    const query: any = { _id: new ObjectId(id) };
    if (company) query.company = company;

    const existing = await db.collection(COLLECTION).findOne(query);
    const result = await db.collection(COLLECTION).deleteOne(query);

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
    }

    logEfAuditEvent({
      action: "record_deleted",
      target: "emission_record",
      companyId: existing?.company || "",
      userId: existing?.userEmail || "",
      module: MODULE,
      recordId: id,
      oldValue: existing,
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
