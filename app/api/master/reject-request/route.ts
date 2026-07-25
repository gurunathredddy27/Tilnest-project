import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { sendRejectionEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const { requestId, rejectionReason } = await req.json();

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

    const emailSent = await sendRejectionEmail({
      to: request.consultantEmail || "consultant@gmail.com",
      organizationName: request.organizationName,
      rejectionReason,
      consultantName: request.consultantName || "Consultant",
    });

    await db
      .collection("tenantRequests")
      .updateOne(
        { requestId },
        {
          $set: {
            status: "REJECTED",
            rejectionReason,
            emailSent,
            rejectedAt: new Date(),
            updatedAt: new Date(),
          },
        }
      );

    return NextResponse.json({
      success: true,
      emailSent,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to reject request",
      },
      { status: 500 }
    );
  }
}
