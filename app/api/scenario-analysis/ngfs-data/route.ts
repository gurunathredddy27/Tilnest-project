import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { NGFS_DATA_COLLECTION } from "@/lib/ghg/scenario-analysis/data/ngfs-data";

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scenario = searchParams.get("scenario");
    const variable = searchParams.get("variable");
    const yearFrom = searchParams.get("yearFrom");
    const yearTo = searchParams.get("yearTo");
    const region = searchParams.get("region");

    await client.connect();
    const db = client.db("tilnest");

    const filter: Record<string, unknown> = {};

    if (scenario) filter.scenario = { $regex: escapeRegex(scenario), $options: "i" };
    if (variable) filter.variable = { $regex: escapeRegex(variable), $options: "i" };
    if (region) filter.region = { $regex: escapeRegex(region), $options: "i" };
    if (yearFrom || yearTo) {
      filter.year = {};
      if (yearFrom) (filter.year as Record<string, number>).$gte = Number(yearFrom);
      if (yearTo) (filter.year as Record<string, number>).$lte = Number(yearTo);
    }

    const docs = await db
      .collection(NGFS_DATA_COLLECTION)
      .find(filter)
      .sort({ scenario: 1, variable: 1, year: 1 })
      .toArray();

    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch NGFS data" },
      { status: 500 }
    );
  }
}