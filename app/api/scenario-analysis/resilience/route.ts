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

    const evaluation = await db
      .collection("scenario_resilience_evaluations")
      .findOne({ company, financialYear });

    return NextResponse.json({ success: true, evaluation: evaluation || null });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch resilience evaluation" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, evaluation } = body;

    if (!company || !financialYear || !evaluation) {
      return NextResponse.json(
        { success: false, message: "Missing company, financialYear, or evaluation" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const doc = {
      company,
      financialYear,
      resourceFlexibility: evaluation.resourceFlexibility || "",
      diversificationOptions: evaluation.diversificationOptions || "",
      capitalReallocation: evaluation.capitalReallocation || "",
      overallReadiness: evaluation.overallReadiness || "",
      updatedAt: new Date(),
    };

    const result = await db
      .collection("scenario_resilience_evaluations")
      .updateOne(
        { company, financialYear },
        { $set: doc, $setOnInsert: { createdAt: new Date() } },
        { upsert: true }
      );

    return NextResponse.json({ success: true, upsertedId: result.upsertedId });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save resilience evaluation" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    await db.collection("scenario_resilience_evaluations").deleteOne({
      company, financialYear,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete resilience evaluation" },
      { status: 500 }
    );
  }
}
