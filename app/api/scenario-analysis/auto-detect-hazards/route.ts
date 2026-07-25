import { NextResponse } from "next/server";
import { detectHazardsForAssets } from "@/lib/ghg/scenario-analysis/data/hazard-zones";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const assets: { latitude: number; longitude: number }[] = body.assets || [];

    if (assets.length === 0) {
      return NextResponse.json({ hazards: [], perAsset: {} });
    }

    const perAsset = detectHazardsForAssets(assets);

    const allHazards = new Set<string>();
    for (const hazards of Object.values(perAsset)) {
      hazards.forEach((h) => allHazards.add(h));
    }

    return NextResponse.json({
      hazards: Array.from(allHazards),
      perAsset,
    });
  } catch (error) {
    console.error("Auto-detect hazards error:", error);
    return NextResponse.json({ error: "Failed to auto-detect hazards" }, { status: 500 });
  }
}
