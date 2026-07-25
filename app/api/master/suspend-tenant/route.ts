import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { tenantId, organization, status } = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const result = await db.collection("tenants").updateOne(
      {
        $or: [
          { tenantId },
          { id: tenantId },
          { organization },
        ],
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update tenant status",
      },
      { status: 500 }
    );
  }
}