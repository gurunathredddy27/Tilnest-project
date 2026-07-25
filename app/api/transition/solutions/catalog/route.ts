import { NextResponse } from "next/server";
import { querySolutions } from "@/lib/transition/solutions";
import type { SolutionQueryParams } from "@/scripts/solution-parsers/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const params: SolutionQueryParams = {};

    const source = searchParams.get("source");
    if (source) params.source = source as any;

    const sector = searchParams.get("sector");
    if (sector) params.sector = sector;

    const cluster = searchParams.get("cluster");
    if (cluster) params.cluster = cluster;

    const classification = searchParams.get("classification");
    if (classification) params.classification = classification as any;

    const search = searchParams.get("search");
    if (search) params.search = search;

    const limit = searchParams.get("limit");
    if (limit) params.limit = parseInt(limit, 10);

    const offset = searchParams.get("offset");
    if (offset) params.offset = parseInt(offset, 10);

    const result = await querySolutions(params);

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("GET /api/transition/solutions/catalog error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
