import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { calculateVehicleEmissionFields } from "@/lib/ghg/mobileVehicleEmissions";
import { saveMobileCombustionResults } from "@/lib/ghg/mobileCombustion";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "vehicles";
const MODULE = "vehicles";

export async function GET(req: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const vehicles = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(vehicles);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch vehicles" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const client = await clientPromise;
    await client.connect();
    const db = client.db("tilnest");

    const emissions = await calculateVehicleEmissionFields({ ...body, efOverrides: body.efOverrides });

    const rawEf = extractEfMetadata(emissions, body);
    const persistedEf = normalizeEfMetadata(rawEf);
    const company = body.company || "";

    const doc = {
      ...body,
      company,
      ...emissions,
      isDraft: body.isDraft === true,
      efMetadata: persistedEf,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection(COLLECTION).insertOne(doc);

    await saveMobileCombustionResults({
      scope3_3: emissions.emissionsScope3_3,
      memoCO2: emissions.memoCO2,
      assetId: String(result.insertedId),
      fuelType: body.fuelType || "Diesel",
      activityDate: body.activityDate,
      company,
      userEmail: body.userEmail,
      financialYear: body.financialYear,
    });

    logEfAuditEvent({
      action: "record_created",
      target: "emission_record",
      companyId: company,
      userId: body.userEmail || "",
      module: MODULE,
      recordId: result.insertedId.toHexString(),
      newValue: { efMetadata: persistedEf, isDraft: doc.isDraft },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      insertedId: result.insertedId,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to add vehicle" }, { status: 500 });
  }
}
