import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get("tenantId");

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: "tenantId is required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const flags = await db.collection("featureFlags").findOne({ tenantId });

    return NextResponse.json({
      success: true,
      flags,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch feature flags" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.tenantId) {
      return NextResponse.json(
        { success: false, error: "tenantId is required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    await db.collection("featureFlags").updateOne(
      { tenantId: body.tenantId },
      {
        $set: {
          ...body,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      flags: body,
    });
  } catch (error) {
        console.error("FEATURE FLAG ERROR:", error);

        return NextResponse.json(
            {
            success: false,
            error: String(error),
            },
            { status: 500 }
        );
        }
}