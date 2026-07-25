import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const region = searchParams.get("region");

    await client.connect();
    const db = client.db("tilnest");
    const filter: any = {};
    if (category) filter.category = category;
    if (region) filter.region = region;

    const docs = await db.collection("lci_emission_factors").find(filter).sort({ key: 1 }).toArray();
    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json({ success: false, data: [], message: "Failed to fetch emission factors" }, { status: 500 });
  }
}
