import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";

    if (!company) {
      return NextResponse.json(
        { success: false, message: "Missing company" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const mappings = await db
      .collection("scenario_opportunity_mappings")
      .find({ company, financialYear })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, mappings });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch opportunity mappings" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, mappings } = body;

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    if (!mappings || !Array.isArray(mappings)) {
      return NextResponse.json(
        { success: false, message: "Missing mappings array" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const ops = mappings.map((m: any) => ({
      updateOne: {
        filter: { company, financialYear, opportunityId: m.opportunityId },
        update: {
          $set: {
            company,
            financialYear,
            opportunityId: m.opportunityId,
            opportunityName: m.opportunityName,
            category: m.category,
            mappedRiskId: m.mappedRiskId,
            mappedRiskName: m.mappedRiskName,
            notes: m.notes || "",
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        upsert: true,
      },
    }));

    await db.collection("scenario_opportunity_mappings").bulkWrite(ops);

    const currentIds = mappings.map((m: any) => m.opportunityId);
    await db.collection("scenario_opportunity_mappings").deleteMany({
      company,
      financialYear,
      opportunityId: { $nin: currentIds },
    });

    return NextResponse.json({ success: true, count: mappings.length });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save opportunity mappings" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");
    const opportunityId = searchParams.get("opportunityId");

    if (!company || !financialYear || !opportunityId) {
      return NextResponse.json(
        { success: false, message: "Missing company, financialYear, or opportunityId" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await db.collection("scenario_opportunity_mappings").deleteOne({
      company, financialYear, opportunityId,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Mapping not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete opportunity mapping" },
      { status: 500 }
    );
  }
}
