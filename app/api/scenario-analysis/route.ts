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

    const config = await db
      .collection("scenario_config")
      .findOne({ company, financialYear });

    return NextResponse.json({
      success: true,
      config: config || null,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch scenario config" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, timeHorizons, justification, selectedScenarios, hazardOverlayMode, selectedHazards } = body;

    if (!company || !financialYear) {
      return NextResponse.json(
        { success: false, message: "Missing company or financialYear" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const config = {
      company,
      financialYear,
      timeHorizons: timeHorizons || [],
      justification: justification || "",
      selectedScenarios: selectedScenarios || [],
      hazardOverlayMode: hazardOverlayMode || "auto",
      selectedHazards: selectedHazards || [],
      updatedAt: new Date(),
    };

    await db.collection("scenario_config").updateOne(
      { company, financialYear },
      { $set: config, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );

    return NextResponse.json({ success: true, config });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save scenario config" },
      { status: 500 }
    );
  }
}
