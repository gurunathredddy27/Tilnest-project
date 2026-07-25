import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    await client.connect();
    const db = client.db("tilnest");
    const filter: any = {};
    if (type) filter.type = type;

    const docs = await db.collection("lci_framework_tags").find(filter).toArray();
    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json({ success: false, data: [], message: "Failed to fetch framework tags" }, { status: 500 });
  }
}
