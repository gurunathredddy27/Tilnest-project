import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ACS_DATA_COLLECTION, ACS_REGIONAL_FALLBACKS } from "@/lib/ghg/scenario-analysis/data/acs-data";

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const region = searchParams.get("region");
    const peril = searchParams.get("peril");
    const scenario = searchParams.get("scenario");
    const year = searchParams.get("year");

    await client.connect();
    const db = client.db("tilnest");

    const filter: Record<string, unknown> = {};
    if (region) filter.region = { $regex: escapeRegex(region), $options: "i" };
    if (peril) filter.peril = { $regex: escapeRegex(peril), $options: "i" };
    if (scenario) filter.scenario = { $regex: escapeRegex(scenario), $options: "i" };
    if (year) filter.year = Number(year);

    const docs = await db
      .collection(ACS_DATA_COLLECTION)
      .find(filter)
      .toArray();

    if (docs.length > 0) {
      return NextResponse.json({ success: true, source: "database", data: docs });
    }

    // Fallback response if DB is empty
    const regKey = (region || "NSW").toUpperCase();
    const fallback = ACS_REGIONAL_FALLBACKS[regKey] || ACS_REGIONAL_FALLBACKS["NSW"];

    return NextResponse.json({
      success: true,
      source: "fallback",
      region: regKey,
      data: fallback,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch ACS hazard data" },
      { status: 500 }
    );
  }
}
