import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { requestId } = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const request = await db
      .collection("tenantRequests")
      .findOne({ requestId });

    if (!request) {
      return NextResponse.json(
        { success: false, error: "Request not found" },
        { status: 404 }
      );
    }

    await db.collection("tenantRequests").updateOne(
      { requestId },
      {
        $set: {
          status: "ACTIVE",
          updatedAt: new Date(),
        },
      }
    );

    await db.collection("tenants").updateOne(
      { tenantId: request.requestId },
      {
        $set: {
          tenantId: request.requestId,
          organization: request.organizationName,
          licenses: {
            current: 0,
            allowed: request.requestedLicenses,
          },
          consultantEmail: request.consultantEmail,
          consultantName: request.consultantName,
          frameworks: request.requestedFrameworks || [],
          status: "Active",
          onboardingProgress: 0,
          createdFromRequestId: request.requestId,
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
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to approve request" },
      { status: 500 }
    );
  }
}