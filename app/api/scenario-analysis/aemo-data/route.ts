import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { AEMO_DATA_COLLECTION } from "@/lib/ghg/scenario-analysis/data/aemo-data";

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dataset = searchParams.get("dataset");
    const region = searchParams.get("region");
    const yearFrom = searchParams.get("yearFrom");
    const yearTo = searchParams.get("yearTo");
    const variable = searchParams.get("variable");
    const scenario = searchParams.get("scenario");

    await client.connect();
    const db = client.db("tilnest");

    const filter: Record<string, unknown> = {};
    if (dataset) filter.dataset = { $regex: escapeRegex(dataset), $options: "i" };
    if (region) filter.region = { $regex: escapeRegex(region), $options: "i" };
    if (variable) filter.variable = { $regex: escapeRegex(variable), $options: "i" };
    if (scenario) filter.scenario = scenario;
    if (yearFrom || yearTo) {
      filter.year = {};
      if (yearFrom) (filter.year as Record<string, number>).$gte = Number(yearFrom);
      if (yearTo) (filter.year as Record<string, number>).$lte = Number(yearTo);
    }

    const docs = await db
      .collection(AEMO_DATA_COLLECTION)
      .find(filter)
      .sort({ dataset: 1, region: 1, year: 1 })
      .toArray();

    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch AEMO data" },
      { status: 500 }
    );
  }
}