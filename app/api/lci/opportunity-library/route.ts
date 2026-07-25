import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET() {
  try {
    await client.connect();
    const db = client.db("tilnest");
    const docs = await db.collection("lci_opportunity_library").find({}).sort({ id: 1 }).toArray();
    return NextResponse.json({ success: true, data: docs });
  } catch (error) {
    return NextResponse.json({ success: false, data: [], message: "Failed to fetch opportunity library" }, { status: 500 });
  }
}
