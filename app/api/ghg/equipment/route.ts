import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");

    const query: any = {};
    if (company) query.company = company;

    const equipment = await db
      .collection("ghg_equipment")
      .find(query)
      .toArray();

    return NextResponse.json(equipment);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch equipment" },
      { status: 500 }
    );
  }
}