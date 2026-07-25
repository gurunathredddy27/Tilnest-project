import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");

    await client.connect();
    const db = client.db("tilnest");
    const filter: any = {};
    if (category) filter.dataType = category;

    const docs = await db.collection("lci_reference_data").find(filter).toArray();
    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json({ success: false, data: [], message: "Failed to fetch reference data" }, { status: 500 });
  }
}
