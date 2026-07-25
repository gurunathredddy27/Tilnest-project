import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { computeSummary } from "@/lib/ghg/aggregation";

export async function POST(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const body = await req.json();

    const quantity = Number(body.quantity || 0);
    const emissionFactor = Number(body.emissionFactor || 0);
    const emissions = quantity * emissionFactor;

    const entry = {
      userEmail: body.userEmail,
      company: body.company,
      scope: body.scope,
      category: body.category,
      activity: body.activity,
      quantity,
      unit: body.unit,
      emissionFactor,
      emissions,
      financialYear: body.financialYear || "FY2026",
      type: body.type || undefined,
      createdAt: new Date(),
    };

    await db.collection("ghg_entries").insertOne(entry);

    return NextResponse.json({
      success: true,
      entry,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to save GHG entry" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);

    const userEmail = searchParams.get("userEmail");
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear") || "FY2026";

    const summary = await computeSummary(db, company || "", financialYear);

    return NextResponse.json({
      success: true,
      entries: [],
      summary,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to load GHG entries" },
      { status: 500 }
    );
  }
}
