import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";


export async function GET(req: Request) {
  try {
    const consultantEmail =
      req.headers.get("x-user-email") || "consultant@gmail.com";

    const client = await clientPromise;

    const requests = await client
      .db("tilnest")
      .collection("tenantRequests")
      .find({ consultantEmail })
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
        error: "Failed to load requests",
      },
      { status: 500 }
    );
  }
}


export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;

    const consultantEmail =
      body.consultantEmail || "consultant@gmail.com";

    const request = {
      requestId: `REQ-${Date.now()}`,

      consultantEmail,

      consultantName:
        body.consultantName || "Demo Consultant",

      organizationName: body.organizationName,

      requestedLicenses: body.requestedLicenses,

      requestedFrameworks: body.requestedFrameworks,

      notes: body.notes,

      status: body.status || "DRAFT",

      rejectionReason: "",

      createdAt: new Date(),
    };

    await client
      .db("tilnest")
      .collection("tenantRequests")
      .insertOne(request);

    return NextResponse.json({
      success: true,
      request,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create request",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { requestId, status, organizationName, requestedLicenses, requestedFrameworks, notes } = body;

    if (!requestId || !status) {
      return NextResponse.json(
        { success: false, error: "requestId and status are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;

    const updateFields: Record<string, any> = {
      status,
      updatedAt: new Date(),
    };

    if (organizationName) updateFields.organizationName = organizationName;
    if (requestedLicenses) updateFields.requestedLicenses = requestedLicenses;
    if (requestedFrameworks) updateFields.requestedFrameworks = requestedFrameworks;
    if (notes !== undefined) updateFields.notes = notes;

    await client
      .db("tilnest")
      .collection("tenantRequests")
      .updateOne(
        { requestId },
        { $set: updateFields }
      );

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update request",
      },
      { status: 500 }
    );
  }
}