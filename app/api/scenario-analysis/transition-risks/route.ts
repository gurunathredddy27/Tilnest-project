import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";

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

    const risks = await db
      .collection("scenario_transition_risks")
      .find({ company, financialYear })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, risks });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch transition risks" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, risk, zone, risks: bulkRisks } = body;

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    if (bulkRisks && Array.isArray(bulkRisks)) {
      const incomingIds = bulkRisks.map((r: any) => r.riskId);

      const ops = bulkRisks.map((r: any) => ({
        updateOne: {
          filter: { company, financialYear, riskId: r.riskId },
          update: {
            $set: {
              company,
              financialYear,
              riskId: r.riskId,
              name: r.name,
              category: r.category,
              description: r.description,
              applicableTo: r.applicableTo,
              zone: r.zone,
              isCustom: r.isCustom || false,
              source: r.source || "",
              updatedAt: new Date(),
            },
            $setOnInsert: { createdAt: new Date() },
          },
          upsert: true,
        },
      }));

      await db.collection("scenario_transition_risks").bulkWrite(ops);

      await db.collection("scenario_transition_risks").deleteMany({
        company,
        financialYear,
        riskId: { $nin: incomingIds },
      });

      return NextResponse.json({ success: true, count: bulkRisks.length });
    }

    if (risk) {
      const doc = {
        company,
        financialYear,
        riskId: risk.riskId || `CUSTOM-${Date.now()}`,
        name: risk.name,
        category: risk.category || "POLICY",
        description: risk.description || "",
        applicableTo: risk.applicableTo || ["DIRECT_OPERATIONS"],
        zone: zone || "LIBRARY",
        isCustom: risk.isCustom || false,
        source: risk.source || "Custom",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await db.collection("scenario_transition_risks").insertOne(doc);
      return NextResponse.json({ success: true, insertedId: result.insertedId });
    }

    return NextResponse.json(
      { success: false, message: "Missing risk or risks array" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save transition risk" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Missing id" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await db.collection("scenario_transition_risks").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Risk not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete transition risk" },
      { status: 500 }
    );
  }
}
