import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  try {
    const client = await clientPromise;

    const requests = await client
      .db("tilnest")
      .collection("tenantRequests")
      .find({ status: "PENDING_APPROVAL" })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      requests,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to load pending requests",
      },
      { status: 500 }
    );
  }
}