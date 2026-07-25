import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const consultantEmail =
      req.headers.get("x-user-email") || "consultant@gmail.com";

    const client = await clientPromise;

    const tenants = await client
      .db("tilnest")
      .collection("tenants")
      .find({ consultantEmail })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      tenants,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to load tenants" },
      { status: 500 }
    );
  }
}