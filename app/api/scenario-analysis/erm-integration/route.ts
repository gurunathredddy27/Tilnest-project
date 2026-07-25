import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";

    if (!company) {
      return NextResponse.json({ success: false, message: "Missing company" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");
    const data = await db.collection("scenario_erm_integration").findOne({ company, financialYear });

    return NextResponse.json({ success: true, data: data || null });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to fetch ERM integration data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, entries } = body;

    if (!company || !financialYear) {
      return NextResponse.json({ success: false, message: "Missing company or financialYear" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");

    const doc = {
      company,
      financialYear,
      entries: entries || [],
      updatedAt: new Date(),
    };

    await db.collection("scenario_erm_integration").updateOne(
      { company, financialYear },
      { $set: doc, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to save ERM integration data" }, { status: 500 });
  }
}
