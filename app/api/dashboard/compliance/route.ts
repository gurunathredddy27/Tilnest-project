import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");

    if (!company) {
      return NextResponse.json(
        { success: false, error: "Missing company" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const compliance = await db
      .collection("complianceProgress")
      .findOne({ company });

    if (compliance?.frameworks) {
      return NextResponse.json({ success: true, frameworks: compliance.frameworks });
    }

    return NextResponse.json({
      success: true,
      frameworks: [
        { name: "ASRS", progress: 85 },
        { name: "ISSB", progress: 72 },
        { name: "GRI", progress: 68 },
        { name: "ESRS", progress: 91 },
      ],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
