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

    const doc = await db
      .collection("scenario_physical_risk_outputs")
      .findOne({ company, financialYear });

    return NextResponse.json({ success: true, data: doc || null });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch physical risk outputs" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, totalAssetValue, capexAdaptationGap, vulnerabilityMatrix } = body;

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const doc = {
      company,
      financialYear,
      totalAssetValue: totalAssetValue ?? 0,
      capexAdaptationGap: capexAdaptationGap ?? 0,
      vulnerabilityMatrix: vulnerabilityMatrix ?? {
        LOW: { LOW: 0, MEDIUM: 0, HIGH: 0 },
        MEDIUM: { LOW: 0, MEDIUM: 0, HIGH: 0 },
        HIGH: { LOW: 0, MEDIUM: 0, HIGH: 0 },
      },
      updatedAt: new Date(),
    };

    await db
      .collection("scenario_physical_risk_outputs")
      .updateOne(
        { company, financialYear },
        { $set: doc, $setOnInsert: { createdAt: new Date() } },
        { upsert: true }
      );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save physical risk outputs" },
      { status: 500 }
    );
  }
}
