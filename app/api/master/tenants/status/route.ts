import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { tenantId, status } = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    await db.collection("tenants").updateOne(
      { id: tenantId },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update tenant status",
      },
      { status: 500 }
    );
  }
}

