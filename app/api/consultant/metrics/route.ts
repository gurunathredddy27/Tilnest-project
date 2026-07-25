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
      .toArray();

    const activeClients = requests.filter(
      (r: any) => r.status === "ACTIVE"
    ).length;

    const pendingApproval = requests.filter(
      (r: any) => r.status === "PENDING_APPROVAL"
    ).length;

    const rejected = requests.filter(
      (r: any) => r.status === "REJECTED"
    ).length;

    const suspended = requests.filter(
      (r: any) => r.status === "SUSPENDED"
    ).length;

    const onboardingProgress = requests.length
      ? Math.round((activeClients / requests.length) * 100)
      : 0;

    return NextResponse.json({
      success: true,
      metrics: {
        activeClients,
        pendingApproval,
        rejected,
        suspended,
        onboardingProgress,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to load consultant metrics",
      },
      { status: 500 }
    );
  }
}