import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear") || "FY2026";

    if (!company) {
      return NextResponse.json(
        { success: false, message: "Missing company" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const query: any = { company, financialYear };
    const records = await db
      .collection("assessments")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      records,
      total: records.length,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch assessments", error },
      { status: 500 }
    );
  }
}
