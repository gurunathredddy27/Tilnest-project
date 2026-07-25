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

    const quantifications = await db
      .collection("scenario_risk_quantifications")
      .find({ company, financialYear })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, quantifications });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch quantifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, quantifications } = body;

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    if (!quantifications || !Array.isArray(quantifications)) {
      return NextResponse.json(
        { success: false, message: "Missing quantifications array" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const ops = quantifications.map((q: any) => ({
      updateOne: {
        filter: { company, financialYear, riskId: q.riskId },
        update: {
          $set: {
            company,
            financialYear,
            riskId: q.riskId,
            riskName: q.riskName,
            category: q.category,
            horizons: q.horizons,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        upsert: true,
      },
    }));

    await db.collection("scenario_risk_quantifications").bulkWrite(ops);
    return NextResponse.json({ success: true, count: quantifications.length });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save quantifications" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");
    const riskId = searchParams.get("riskId");

    if (!company || !financialYear || !riskId) {
      return NextResponse.json(
        { success: false, message: "Missing company, financialYear, or riskId" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await db.collection("scenario_risk_quantifications").deleteOne({
      company, financialYear, riskId,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Quantification not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete quantification" },
      { status: 500 }
    );
  }
}
